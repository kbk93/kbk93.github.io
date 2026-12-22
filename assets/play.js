// Play! — seven games that run entirely in the visitor's browser.
// No server and nothing saved here. Online games (challenges from assets/arena.js)
// send their moves through the free public MQTT brokers of assets/online.js.
(function () {
  'use strict';
  var root = document.getElementById('play');
  if (!root) return;
  var stage = document.getElementById('play-stage');
  var picks = Array.prototype.slice.call(root.querySelectorAll('[data-game]'));
  var current = null;

  // ---------- small helpers ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  // Segmented choice: [['cpu','Vs computer'],['two','2 players']]
  function seg(label, options, value, onchange) {
    var box = el('div', { class: 'pl-seg', role: 'group', 'aria-label': label });
    var btns = options.map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': String(o[0] === value) });
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        onchange(o[0]);
      });
      box.appendChild(b);
      return b;
    });
    return box;
  }
  function frame(title, intro) {
    var head = el('div', { class: 'pl-head' }, [
      el('h2', { text: title }),
      el('button', { type: 'button', class: 'btn outline pl-back', text: '← Other games', onclick: function () { close(); } })
    ]);
    var box = el('div', { class: 'pl-game' }, [head, el('p', { class: 'pl-intro', text: intro })]);
    stage.appendChild(box);
    return box;
  }
  function rand(n) { return Math.floor(Math.random() * n); }
  function fitCanvas(cv, lw, lh, reserve) {
    // Size a canvas to its container and the screen height; return the scale (css px per logical unit).
    var wrapW = cv.parentNode.clientWidth;
    var maxH = Math.max(260, window.innerHeight - (reserve || 200));
    var w = Math.min(wrapW, maxH * lw / lh);
    var h = w * lh / lw;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    var s = w / lw;
    cv.getContext('2d').setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
    return s;
  }

  // ---------- online play (a challenge accepted in the lobby, assets/arena.js) ----------
  // ol = { net, role (0 = the one who challenged, 1 = the one who accepted), me, opp, report, done }
  function oName(ol, idx) { return idx === ol.role ? ol.me.n : ol.opp.n; }
  function onlineFrame(box, ol, api) {
    var vs = el('div', { class: 'pl-vs', translate: 'no' }, [
      el('span', {}, [el('i', { text: ol.me.a, 'aria-hidden': 'true' }), ' ' + ol.me.n]),
      el('b', { text: 'vs' }),
      el('span', {}, [el('i', { text: ol.opp.a, 'aria-hidden': 'true' }), ' ' + ol.opp.n])
    ]);
    var line = el('p', { class: 'pl-net', 'aria-live': 'polite', text: 'Waiting for ' + ol.opp.n + ' to join…' });
    var intro = box.querySelector('.pl-intro');
    box.insertBefore(vs, intro.nextSibling);
    box.insertBefore(line, vs.nextSibling);
    var st = { gone: false, ready: false }, hideT;
    function show(t, cls, hideAfter) {
      clearTimeout(hideT); line.hidden = false; line.textContent = t; line.className = 'pl-net ' + (cls || '');
      if (hideAfter) hideT = setTimeout(function () { line.hidden = true; }, hideAfter);
    }
    ol.net.on(function (k) {
      if (k === 'ready') { st.ready = true; show('Connected. Good game!', 'ok', 3500); api.ready(); }
      else if (k === 'back') { show(ol.opp.n + ' is back.', 'ok', 3000); if (api.back) api.back(); }
      else if (k === 'lost') show(ol.opp.n + '’s connection dropped. Waiting for them…', 'warn');
      else if (k === 'left' || k === 'noshow') {
        st.gone = true;
        if (k === 'noshow') show(ol.opp.n + ' didn’t join the game.', 'warn');
        else if (api.live()) { show(ol.opp.n + ' left the game. You win.', 'warn'); ol.report('w'); }
        else show(ol.opp.n + ' left.', 'warn');
        api.end();
      }
    });
    return st;
  }
  // Same, for a game of 3 or 4 (Ludo tables): ol.players[role] is each player.
  function groupFrame(box, ol, api) {
    var vs = el('div', { class: 'pl-vs', translate: 'no' });
    ol.players.forEach(function (p, k) {
      if (k) vs.appendChild(el('b', { text: '·' }));
      vs.appendChild(el('span', {}, [el('i', { text: p.a, 'aria-hidden': 'true' }), ' ' + p.n]));
    });
    var line = el('p', { class: 'pl-net', 'aria-live': 'polite', text: 'Waiting for everyone to join…' });
    var intro = box.querySelector('.pl-intro');
    box.insertBefore(vs, intro.nextSibling);
    box.insertBefore(line, vs.nextSibling);
    var st = { gone: false }, hideT;
    function show(t, cls, hideAfter) {
      clearTimeout(hideT); line.hidden = false; line.textContent = t; line.className = 'pl-net ' + (cls || '');
      if (hideAfter) hideT = setTimeout(function () { line.hidden = true; }, hideAfter);
    }
    ol.net.on(function (k, d) {
      var who = typeof d === 'number' && ol.players[d] ? ol.players[d].n : 'A player';
      if (k === 'ready') { show('Everyone is here. Good game!', 'ok', 3500); api.ready(); }
      else if (k === 'back') { show(who + ' is back.', 'ok', 3000); api.back(); }
      else if (k === 'lost') show(who + '’s connection dropped. Waiting for them…', 'warn');
      else if (k === 'left') { show(who + ' left the game.', 'warn', ol.net.gone ? 0 : 6000); st.gone = !!ol.net.gone; api.left(d); }
      else if (k === 'noshow') { st.gone = true; show('Nobody joined the game.', 'warn'); api.end(); }
    });
    return st;
  }
  // Shared state for turn-based games: whoever moves sends the whole position.
  function Sync(ol, get, set) {
    var v = 0;
    ol.net.on(function (k, d) { if (k === 'st' && d && typeof d.v === 'number' && d.v > v) { v = d.v; set(d.s); } });
    return {
      push: function () { v++; ol.net.send('st', { v: v, s: get() }); },
      again: function () { if (v) ol.net.send('st', { v: v, s: get() }); },
      has: function () { return v > 0; }
    };
  }

  // ---------- page logic: pick a game, it opens below ----------
  function leaveOnline() {
    // true if it's fine to leave the current game
    if (!current || !current.ol) return true;
    if (current.live && current.live() && !current.net.gone) {
      if (!confirm('Leave this game? It counts as a loss.')) return false;
      current.ol.report('l');
    }
    current.ol.done();
    return true;
  }
  function open(name, ol) {
    if (!GAMES[name]) return;
    if (!ol && !leaveOnline()) return;
    if (ol && current && current.ol && current.ol !== ol) { current.ol.done(); }
    if (current && current.stop) current.stop();
    stage.innerHTML = '';
    stage.hidden = false;
    picks.forEach(function (p) { p.setAttribute('aria-pressed', String(p.getAttribute('data-game') === name)); });
    root.classList.add('playing');
    current = GAMES[name](ol || null);
    if (ol) current.ol = ol;
    try { history.replaceState(null, '', '#' + name); } catch (e) {}
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function close() {
    if (!leaveOnline()) return;
    if (current && current.stop) current.stop();
    current = null;
    stage.innerHTML = '';
    stage.hidden = true;
    root.classList.remove('playing');
    picks.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  picks.forEach(function (p) {
    p.addEventListener('click', function () { open(p.getAttribute('data-game')); });
  });
  window.addEventListener('pagehide', function () {
    if (current && current.ol) { if (current.live && current.live()) current.ol.report('l'); current.ol.done(); }
  });

  // =====================================================================
  // TIC-TAC-TOE
  // =====================================================================
  function ticTacToe(ol) {
    var ME = ol ? (ol.role === 0 ? 'X' : 'O') : null;
    var box = frame('Tic-tac-toe', 'Line up three in a row, across, down or diagonally. You are ' + (ME === 'O' ? '○' : '✕') + '.');
    var mode = ol ? 'online' : 'cpu', level = 'hard', b, turn, over, starter = 'X', score = { X: 0, O: 0, D: 0 }, timer = null;
    var round = 0, reported = -1, ready = !ol, net = null, sync = null;
    var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    var lvlSeg = seg('Level', [['easy', 'Easy'], ['hard', 'Unbeatable']], level, function (v) { level = v; reset(true); });
    var controls = el('div', { class: 'pl-controls' }, [
      seg('Mode', [['cpu', 'Vs computer'], ['two', '2 players']], mode, function (v) {
        mode = v; lvlSeg.hidden = v !== 'cpu'; score = { X: 0, O: 0, D: 0 }; starter = 'X'; reset(true);
      }),
      lvlSeg
    ]);
    if (ol) controls.hidden = true;
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var grid = el('div', { class: 'ttt', translate: 'no' });
    var cells = [];
    for (var i = 0; i < 9; i++) {
      (function (i) {
        var c = el('button', { type: 'button', 'aria-label': 'Square ' + (i + 1) });
        c.addEventListener('click', function () { human(i); });
        grid.appendChild(c); cells.push(c);
      })(i);
    }
    var scoreLine = el('p', { class: 'pl-score' });
    var again = el('button', { type: 'button', class: 'btn', text: 'New round', onclick: function () { if (ol && !over) return; reset(false); if (sync) sync.push(); } });
    box.appendChild(controls); box.appendChild(status); box.appendChild(grid); box.appendChild(scoreLine);
    box.appendChild(el('div', { class: 'btns' }, [again]));

    function names() {
      if (ol) return { X: ME === 'X' ? 'You' : ol.opp.n, O: ME === 'O' ? 'You' : ol.opp.n };
      return mode === 'cpu' ? { X: 'You', O: 'Computer' } : { X: 'Player ✕', O: 'Player ○' };
    }
    function winner(bd) {
      for (var i = 0; i < 8; i++) {
        var l = LINES[i];
        if (bd[l[0]] && bd[l[0]] === bd[l[1]] && bd[l[0]] === bd[l[2]]) return { p: bd[l[0]], line: l };
      }
      return bd.indexOf('') < 0 ? { p: 'D' } : null;
    }
    function draw() {
      var w = winner(b);
      cells.forEach(function (c, i) {
        c.textContent = b[i] === 'X' ? '✕' : b[i] === 'O' ? '○' : '';
        c.className = (b[i] === 'X' ? 'x' : b[i] === 'O' ? 'o' : '') + (w && w.line && w.line.indexOf(i) >= 0 ? ' win' : '');
        c.disabled = !!b[i] || over || !ready || (ol && turn !== ME);
      });
      var n = names();
      scoreLine.textContent = n.X + ' ' + score.X + ' · Draws ' + score.D + ' · ' + n.O + ' ' + score.O;
      again.disabled = !!ol && (!over || !ready);
    }
    function finish() {
      var w = winner(b);
      if (!w) return false;
      if (!over) { over = true; score[w.p]++; }
      var n = names();
      if (ol) {
        status.textContent = w.p === 'D' ? "It's a draw." : w.p === ME ? 'You win!' : ol.opp.n + ' wins.';
        if (reported !== round) { reported = round; ol.report(w.p === 'D' ? 'd' : w.p === ME ? 'w' : 'l'); }
      } else status.textContent = w.p === 'D' ? "It's a draw." : (mode === 'cpu' ? (w.p === 'X' ? 'You win!' : 'The computer wins.') : n[w.p] + ' wins!');
      return true;
    }
    function next() {
      draw();
      if (finish()) { draw(); return; }
      if (over) { draw(); return; }
      var n = names();
      if (ol) status.textContent = !ready ? 'Waiting for ' + ol.opp.n + '…' : turn === ME ? 'Your turn.' : ol.opp.n + '’s turn…';
      else status.textContent = (mode === 'cpu' ? (turn === 'X' ? 'Your turn.' : 'The computer is thinking…') : n[turn] + "'s turn.");
      if (mode === 'cpu' && turn === 'O') timer = setTimeout(cpu, 450);
    }
    function human(i) {
      if (over || b[i] || !ready || (mode === 'cpu' && turn === 'O') || (ol && turn !== ME)) return;
      b[i] = turn; turn = turn === 'X' ? 'O' : 'X'; next();
      if (sync) sync.push();
    }
    function minimax(bd, p, depth) {
      var w = winner(bd);
      if (w) return { s: w.p === 'O' ? 10 - depth : w.p === 'X' ? depth - 10 : 0 };
      var best = { s: p === 'O' ? -99 : 99, m: -1 };
      for (var i = 0; i < 9; i++) if (!bd[i]) {
        bd[i] = p;
        var r = minimax(bd, p === 'O' ? 'X' : 'O', depth + 1);
        bd[i] = '';
        if ((p === 'O' && r.s > best.s) || (p === 'X' && r.s < best.s) || (r.s === best.s && Math.random() < 0.3)) best = { s: r.s, m: i };
      }
      return best;
    }
    function cpu() {
      if (over) return;
      var free = []; b.forEach(function (v, i) { if (!v) free.push(i); });
      var m = (level === 'easy' && Math.random() < 0.55) ? free[rand(free.length)] : minimax(b.slice(), 'O', 0).m;
      b[m] = 'O'; turn = 'X'; next();
    }
    function reset(fresh) {
      clearTimeout(timer);
      if (!fresh) { starter = starter === 'X' ? 'O' : 'X'; round++; }
      b = ['', '', '', '', '', '', '', '', '']; over = false; turn = starter; next();
    }
    if (ol) {
      sync = Sync(ol, function () { return { b: b, turn: turn, over: over, starter: starter, score: score, round: round }; },
        function (st) { b = st.b; turn = st.turn; over = st.over; starter = st.starter; score = st.score; round = st.round; ready = true; next(); });
      net = onlineFrame(box, ol, {
        ready: function () { ready = true; if (ol.role === 0 && !sync.has()) { reset(true); sync.push(); } else { next(); sync.again(); } },
        back: function () { sync.again(); },
        live: function () { return ready && !over && b.some(Boolean); },
        end: function () { over = true; draw(); }
      });
    }
    reset(true);
    return { stop: function () { clearTimeout(timer); }, live: function () { return !!ol && ready && !over && b.some(Boolean); }, net: net };
  }

  // =====================================================================
  // CHESS
  // =====================================================================
  function chess(ol) {
    var box = frame('Chess', 'Tap a piece, then tap where it should go. Pawns that reach the last row become queens.');
    var mode = 'cpu', level = 2, humanColor = 'w', s, hist, sel = -1, legalNow = [], last = null, over = false, thinking = false, timer = null;
    var GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
    var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    var KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    var KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    var RD = [[-1,0],[1,0],[0,-1],[0,1]], BD = [[-1,-1],[-1,1],[1,-1],[1,1]];

    function col(p) { return p ? (p === p.toUpperCase() ? 'w' : 'b') : null; }
    function on(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
    function start() {
      var rows = ['rnbqkbnr', 'pppppppp', '', '', '', '', 'PPPPPPPP', 'RNBQKBNR'], b = [];
      rows.forEach(function (r) { for (var c = 0; c < 8; c++) b.push(r[c] || ''); });
      return { b: b, turn: 'w', cs: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1, half: 0 };
    }
    function attacked(b, sq, by) {
      var r = sq >> 3, c = sq & 7, i, d, rr, cc, p;
      var pr = by === 'w' ? r + 1 : r - 1, P = by === 'w' ? 'P' : 'p';
      if (on(pr, c - 1) && b[pr * 8 + c - 1] === P) return true;
      if (on(pr, c + 1) && b[pr * 8 + c + 1] === P) return true;
      var N = by === 'w' ? 'N' : 'n', K = by === 'w' ? 'K' : 'k';
      for (i = 0; i < 8; i++) {
        rr = r + KN[i][0]; cc = c + KN[i][1];
        if (on(rr, cc) && b[rr * 8 + cc] === N) return true;
        rr = r + KG[i][0]; cc = c + KG[i][1];
        if (on(rr, cc) && b[rr * 8 + cc] === K) return true;
      }
      var R = by === 'w' ? 'R' : 'r', B = by === 'w' ? 'B' : 'b', Q = by === 'w' ? 'Q' : 'q';
      for (i = 0; i < 4; i++) {
        d = RD[i]; rr = r + d[0]; cc = c + d[1];
        while (on(rr, cc)) { p = b[rr * 8 + cc]; if (p) { if (p === R || p === Q) return true; break; } rr += d[0]; cc += d[1]; }
        d = BD[i]; rr = r + d[0]; cc = c + d[1];
        while (on(rr, cc)) { p = b[rr * 8 + cc]; if (p) { if (p === B || p === Q) return true; break; } rr += d[0]; cc += d[1]; }
      }
      return false;
    }
    function pseudo(s, capsOnly) {
      var b = s.b, me = s.turn, them = me === 'w' ? 'b' : 'w', out = [], sq, p, t, r, c, i, rr, cc, q, dirs;
      function add(f, to, extra) {
        var m = { f: f, t: to, cap: b[to] };
        if (extra) for (var k in extra) m[k] = extra[k];
        if (!capsOnly || m.cap || m.ep || m.promo) out.push(m);
      }
      for (sq = 0; sq < 64; sq++) {
        p = b[sq]; if (!p || col(p) !== me) continue;
        t = p.toLowerCase(); r = sq >> 3; c = sq & 7;
        if (t === 'p') {
          var fw = me === 'w' ? -1 : 1, last = me === 'w' ? 0 : 7, home = me === 'w' ? 6 : 1;
          rr = r + fw;
          if (on(rr, c) && !b[rr * 8 + c]) {
            add(sq, rr * 8 + c, rr === last ? { promo: 'q' } : null);
            if (r === home && !b[(rr + fw) * 8 + c]) add(sq, (rr + fw) * 8 + c, { dbl: 1 });
          }
          for (i = -1; i <= 1; i += 2) {
            cc = c + i; if (!on(rr, cc)) continue;
            q = rr * 8 + cc;
            if (b[q] && col(b[q]) === them) add(sq, q, rr === last ? { promo: 'q' } : null);
            else if (q === s.ep) add(sq, q, { ep: 1, cap: me === 'w' ? 'p' : 'P' });
          }
        } else if (t === 'n' || t === 'k') {
          dirs = t === 'n' ? KN : KG;
          for (i = 0; i < 8; i++) {
            rr = r + dirs[i][0]; cc = c + dirs[i][1];
            if (on(rr, cc) && col(b[rr * 8 + cc]) !== me) add(sq, rr * 8 + cc);
          }
          if (t === 'k' && !capsOnly) {
            var home8 = me === 'w' ? 60 : 4, cs = s.cs;
            if (sq === home8 && !attacked(b, sq, them)) {
              var kk = me === 'w' ? 'K' : 'k', qq = me === 'w' ? 'Q' : 'q', rook = me === 'w' ? 'R' : 'r';
              if (cs[kk] && !b[sq + 1] && !b[sq + 2] && b[sq + 3] === rook && !attacked(b, sq + 1, them) && !attacked(b, sq + 2, them)) add(sq, sq + 2, { castle: kk });
              if (cs[qq] && !b[sq - 1] && !b[sq - 2] && !b[sq - 3] && b[sq - 4] === rook && !attacked(b, sq - 1, them) && !attacked(b, sq - 2, them)) add(sq, sq - 2, { castle: qq });
            }
          }
        } else {
          dirs = t === 'r' ? RD : t === 'b' ? BD : RD.concat(BD);
          for (i = 0; i < dirs.length; i++) {
            rr = r + dirs[i][0]; cc = c + dirs[i][1];
            while (on(rr, cc)) {
              q = rr * 8 + cc;
              if (!b[q]) add(sq, q);
              else { if (col(b[q]) === them) add(sq, q); break; }
              rr += dirs[i][0]; cc += dirs[i][1];
            }
          }
        }
      }
      return out;
    }
    function make(s, m) {
      var b = s.b.slice(), p = b[m.f], w = s.turn === 'w';
      b[m.t] = m.promo ? (w ? 'Q' : 'q') : p; b[m.f] = '';
      if (m.ep) b[(m.f >> 3) * 8 + (m.t & 7)] = '';
      if (m.castle === 'K') { b[61] = 'R'; b[63] = ''; }
      if (m.castle === 'Q') { b[59] = 'R'; b[56] = ''; }
      if (m.castle === 'k') { b[5] = 'r'; b[7] = ''; }
      if (m.castle === 'q') { b[3] = 'r'; b[0] = ''; }
      var cs = { K: s.cs.K, Q: s.cs.Q, k: s.cs.k, q: s.cs.q };
      if (p === 'K') cs.K = cs.Q = 0;
      if (p === 'k') cs.k = cs.q = 0;
      [m.f, m.t].forEach(function (x) { if (x === 63) cs.K = 0; if (x === 56) cs.Q = 0; if (x === 7) cs.k = 0; if (x === 0) cs.q = 0; });
      return { b: b, turn: w ? 'b' : 'w', cs: cs, ep: m.dbl ? (m.f + m.t) >> 1 : -1,
        half: (p === 'P' || p === 'p' || m.cap) ? 0 : s.half + 1 };
    }
    function kingSq(b, c) { return b.indexOf(c === 'w' ? 'K' : 'k'); }
    function inCheck(s) { return attacked(s.b, kingSq(s.b, s.turn), s.turn === 'w' ? 'b' : 'w'); }
    function legal(s, capsOnly) {
      var me = s.turn;
      return pseudo(s, capsOnly).filter(function (m) {
        var n = make(s, m);
        return !attacked(n.b, kingSq(n.b, me), n.turn);
      });
    }
    // Evaluation from the side to move's point of view
    function evaluate(s) {
      var b = s.b, score = 0, sq, p, t, r, c, cen, v;
      for (sq = 0; sq < 64; sq++) {
        p = b[sq]; if (!p) continue;
        t = p.toLowerCase(); r = sq >> 3; c = sq & 7;
        cen = 7 - (Math.abs(3.5 - r) + Math.abs(3.5 - c));
        v = VAL[t];
        if (t === 'p') v += (p === 'P' ? (6 - r) : (r - 1)) * 7 + (c > 1 && c < 6 ? 4 : 0);
        else if (t === 'n') v += cen * 5;
        else if (t === 'b') v += cen * 3;
        else if (t === 'q') v += cen;
        else if (t === 'k') v -= cen * 3;
        score += p === p.toUpperCase() ? v : -v;
      }
      return s.turn === 'w' ? score : -score;
    }
    function order(ms) {
      ms.forEach(function (m) { m.o = (m.cap ? 10 * VAL[m.cap.toLowerCase()] + 1000 : 0) + (m.promo ? 900 : 0); });
      ms.sort(function (a, b2) { return b2.o - a.o; });
      return ms;
    }
    var nodes = 0;
    function quiesce(s, a, be, d) {
      nodes++;
      var stand = evaluate(s);
      if (stand >= be) return be;
      if (stand > a) a = stand;
      if (d > 4 || nodes > 400000) return a;
      var ms = order(legal(s, true));
      for (var i = 0; i < ms.length; i++) {
        var sc = -quiesce(make(s, ms[i]), -be, -a, d + 1);
        if (sc >= be) return be;
        if (sc > a) a = sc;
      }
      return a;
    }
    function search(s, depth, a, be, ply) {
      nodes++;
      if (depth === 0) return quiesce(s, a, be, 0);
      var ms = legal(s);
      if (!ms.length) return inCheck(s) ? -100000 + ply : 0;
      order(ms);
      for (var i = 0; i < ms.length; i++) {
        var sc = -search(make(s, ms[i]), depth - 1, -be, -a, ply + 1);
        if (sc >= be) return be;
        if (sc > a) a = sc;
      }
      return a;
    }
    function bestMove(s) {
      nodes = 0;
      var ms = order(legal(s)), best = null, bestS = -Infinity, noise = level === 1 ? 70 : level === 2 ? 12 : 4;
      var depth = level === 1 ? 1 : level === 2 ? 2 : 3;
      for (var i = 0; i < ms.length; i++) {
        var sc = -search(make(s, ms[i]), depth - 1, -Infinity, -bestS + noise, 1) + Math.random() * noise;
        if (sc > bestS) { bestS = sc; best = ms[i]; }
      }
      return best;
    }

    // ----- UI -----
    var hw = 'w', gameNo = 0, res = null, reported = -1, ready = !ol, net = null, sync = null, offerIn = false, offerOut = false;
    function myColor() { return ol ? (ol.role === 0 ? hw : (hw === 'w' ? 'b' : 'w')) : humanColor; }
    var lvlSeg = seg('Level', [['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']], '2', function (v) { level = +v; });
    var colorSeg = seg('Your colour', [['w', 'Play white'], ['b', 'Play black']], 'w', function (v) { humanColor = v; newGame(); });
    var cpuOpts = el('div', { class: 'pl-controls' }, [lvlSeg, colorSeg]);
    var controls = el('div', { class: 'pl-controls' }, [
      seg('Mode', [['cpu', 'Vs computer'], ['two', '2 players']], mode, function (v) { mode = v; cpuOpts.hidden = v !== 'cpu'; newGame(); })
    ]);
    if (ol) { mode = 'online'; controls.hidden = true; cpuOpts.hidden = true; }
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var board = el('div', { class: 'chess', translate: 'no' });
    var cells = [];
    for (var i = 0; i < 64; i++) {
      (function () {
        var c = el('button', { type: 'button' });
        c.addEventListener('click', function () { tap(+c.getAttribute('data-sq')); });
        board.appendChild(c); cells.push(c);
      })();
    }
    var undoBtn = el('button', { type: 'button', class: 'btn outline', text: 'Undo', onclick: undo });
    var newBtn = el('button', { type: 'button', class: 'btn', text: ol ? 'Rematch' : 'New game', onclick: function () { if (ol && !over) return; newGame(); if (sync) sync.push(); } });
    var resignBtn = el('button', { type: 'button', class: 'btn outline', text: 'Resign', onclick: function () {
      if (!confirm('Resign this game?')) return;
      res = { resign: myColor() }; finishOnline(); } });
    var drawBtn = el('button', { type: 'button', class: 'btn outline', text: 'Offer a draw', onclick: function () {
      if (offerIn) { res = { draw: 1 }; offerIn = false; finishOnline(); return; }
      offerOut = true; ol.net.send('drawoffer', { g: gameNo }); render(); } });
    box.appendChild(controls); box.appendChild(cpuOpts); box.appendChild(status); box.appendChild(board);
    box.appendChild(el('div', { class: 'btns' }, ol ? [newBtn, drawBtn, resignBtn] : [newBtn, undoBtn]));

    function flipped() { return myColor() === 'b' && (mode === 'cpu' || !!ol); }
    function render() {
      var chk = inCheck(s) ? kingSq(s.b, s.turn) : -1;
      var targets = legalNow.filter(function (m) { return m.f === sel; }).map(function (m) { return m.t; });
      for (var v = 0; v < 64; v++) {
        var sq = flipped() ? 63 - v : v, c = cells[v], p = s.b[sq], r = sq >> 3, cc = sq & 7;
        c.setAttribute('data-sq', sq);
        var cls = ((r + cc) % 2 ? 'd' : 'l');
        if (sq === sel) cls += ' sel';
        if (last && (sq === last.f || sq === last.t)) cls += ' last';
        if (sq === chk) cls += ' chk';
        if (targets.indexOf(sq) >= 0) cls += p ? ' cap' : ' dot';
        c.className = cls;
        c.innerHTML = p ? '<span class="pc ' + col(p) + '">' + GLYPH[p.toLowerCase()] + '︎</span>' : '';
        c.setAttribute('aria-label', 'abcdefgh'[cc] + (8 - r) + (p ? ' ' + (col(p) === 'w' ? 'white ' : 'black ') + ({ k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' })[p.toLowerCase()] : ''));
      }
      undoBtn.disabled = hist.length === 0 || thinking;
      if (ol) {
        var started = hist.length > 0;
        newBtn.hidden = !over; resignBtn.hidden = over || !started; drawBtn.hidden = over || !started;
        drawBtn.textContent = offerIn ? 'Accept the draw' : offerOut ? 'Draw offered…' : 'Offer a draw';
        drawBtn.disabled = offerOut && !offerIn;
        drawBtn.className = 'btn' + (offerIn ? '' : ' outline');
        newBtn.disabled = !ready;
      }
    }
    function result(winColor) {
      // winColor: 'w', 'b' or null for a draw
      if (!ol || reported === gameNo) return;
      reported = gameNo;
      ol.report(winColor === null ? 'd' : winColor === myColor() ? 'w' : 'l');
    }
    function updateStatus() {
      legalNow = legal(s);
      var who = s.turn === 'w' ? 'White' : 'Black';
      if (res) {
        over = true;
        if (res.draw) { status.textContent = 'Draw agreed.'; result(null); }
        else {
          var wc = res.resign === 'w' ? 'b' : 'w';
          status.textContent = (res.resign === myColor() ? 'You resigned. ' + ol.opp.n + ' wins.' : ol.opp.n + ' resigned. You win!');
          result(wc);
        }
        return;
      }
      if (!legalNow.length) {
        over = true;
        if (inCheck(s)) {
          var winner = s.turn === 'w' ? 'Black' : 'White';
          if (ol) status.textContent = 'Checkmate! ' + ((winner === 'White') === (myColor() === 'w') ? 'You win!' : ol.opp.n + ' wins.');
          else status.textContent = 'Checkmate! ' + (mode === 'cpu' ? ((winner === 'White') === (humanColor === 'w') ? 'You win.' : 'The computer wins.') : winner + ' wins.');
          result(winner === 'White' ? 'w' : 'b');
        } else { status.textContent = 'Stalemate: it’s a draw.'; result(null); }
        return;
      }
      var pieces = s.b.filter(function (p) { return p; });
      if (pieces.length === 2 || s.half >= 100) { over = true; status.textContent = pieces.length === 2 ? 'Only the kings are left: it’s a draw.' : 'Fifty moves without a capture or a pawn move: it’s a draw.'; result(null); return; }
      var check = inCheck(s) ? 'Check! ' : '';
      if (ol) status.textContent = !ready ? 'Waiting for ' + ol.opp.n + '…' : check + (s.turn === myColor() ? 'Your move (' + who.toLowerCase() + ').' : ol.opp.n + ' is thinking…');
      else if (mode === 'cpu') status.textContent = check + (s.turn === humanColor ? 'Your move.' : 'The computer is thinking…');
      else status.textContent = check + who + ' to move.';
    }
    function play(m) {
      hist.push({ s: s, last: last });
      s = make(s, m); last = m; sel = -1;
      offerIn = offerOut = false;
      updateStatus(); render();
      if (sync) sync.push();
      if (!over && mode === 'cpu' && s.turn !== humanColor) cpuTurn();
    }
    function finishOnline() { offerIn = offerOut = false; updateStatus(); render(); if (sync) sync.push(); }
    function cpuTurn() {
      thinking = true; render();
      timer = setTimeout(function () {
        var m = bestMove(s);
        thinking = false;
        if (m) play(m);
      }, 60);
    }
    function tap(sq) {
      if (over || thinking || !ready) return;
      if (mode === 'cpu' && s.turn !== humanColor) return;
      if (ol && s.turn !== myColor()) return;
      var mv = legalNow.filter(function (m) { return m.f === sel && m.t === sq; })[0];
      if (mv) { play(mv); return; }
      sel = (col(s.b[sq]) === s.turn && sel !== sq) ? sq : -1;
      render();
    }
    function undo() {
      if (thinking || !hist.length || ol) return;
      var steps = mode === 'cpu' ? (s.turn === humanColor ? 2 : 1) : 1;
      while (steps-- && hist.length) { var h = hist.pop(); s = h.s; last = h.last; }
      over = false; sel = -1; updateStatus(); render();
      if (mode === 'cpu' && s.turn !== humanColor) cpuTurn();
    }
    function newGame() {
      clearTimeout(timer); thinking = false;
      if (ol && hist) { gameNo++; hw = hw === 'w' ? 'b' : 'w'; }
      s = start(); hist = []; sel = -1; last = null; over = false; res = null; offerIn = offerOut = false;
      updateStatus(); render();
      if (mode === 'cpu' && humanColor === 'b') cpuTurn();
    }
    if (ol) {
      sync = Sync(ol, function () { return { s: s, last: last, hw: hw, g: gameNo, res: res, n: hist.length }; },
        function (st) {
          if (st.g !== gameNo) { hist = []; }
          s = st.s; last = st.last; hw = st.hw; gameNo = st.g; res = st.res; ready = true;
          while (hist.length < st.n) hist.push(null);
          hist.length = st.n;
          sel = -1; over = false; offerOut = false; offerIn = false;
          updateStatus(); render();
        });
      ol.net.on(function (k, d) {
        if (k === 'drawoffer' && d && d.g === gameNo && !over) { offerIn = true; status.textContent = ol.opp.n + ' offers a draw.'; render(); }
      });
      net = onlineFrame(box, ol, {
        ready: function () { ready = true; if (ol.role === 0 && !sync.has()) { sync.push(); } else { sync.again(); } updateStatus(); render(); },
        back: function () { sync.again(); },
        live: function () { return ready && !over && hist.length > 0; },
        end: function () { over = true; render(); }
      });
    }
    newGame();
    return { stop: function () { clearTimeout(timer); }, live: function () { return !!ol && ready && !over && hist.length > 0; }, net: net };
  }

  // =====================================================================
  // POOL (8-ball, simplified)
  // =====================================================================
  function pool(ol) {
    var box = frame('Pool', 'Eight-ball. Tap or drag on the table to aim, set the power, then shoot. Pot all your balls (solids or stripes), then the black 8.');
    var mode = 'cpu';
    var W = 400, H = 760, R = 10.5, M = 26, CW = W + 2 * M, CH = H + 2 * M;
    var POCKETS = [[0, 0, 19], [W, 0, 19], [0, H / 2, 17], [W, H / 2, 17], [0, H, 19], [W, H, 19]];
    var COLORS = ['#ffffff', '#f2c230', '#1f4fbf', '#d23a2a', '#5b2a86', '#f07c1b', '#1d7a3e', '#7a1f1f', '#111111'];
    var balls, players, cur, groups, moving, shot, aim = { x: 0, y: -1 }, over, raf = 0, cpuTimer = null, scale = 1;
    // online: whoever shoots runs the rules and sends the result; the other one replays the shot
    var ready = !ol, net = null, sync = null, byMe = false, pending = null, shotNo = 0, gameNo = 0, brk = 0, reported = -1, lastMsg = '', winnerIdx = -1, aimSent = 0;
    if (ol) mode = 'online';

    var controls = el('div', { class: 'pl-controls' }, [
      seg('Mode', [['cpu', 'Vs computer'], ['two', '2 players']], mode, function (v) { mode = v; newGame(); })
    ]);
    if (ol) controls.hidden = true;
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var info = el('p', { class: 'pl-score' });
    var wrap = el('div', { class: 'pl-canvas' });
    var cv = el('canvas', { 'aria-label': 'Pool table' });
    wrap.appendChild(cv);
    var power = el('input', { type: 'range', min: '5', max: '100', value: '55', 'aria-label': 'Power' });
    var shootBtn = el('button', { type: 'button', class: 'btn', text: 'Shoot', onclick: function () { shoot(); } });
    var bar = el('div', { class: 'pl-shoot' }, [el('label', {}, ['Power ', power]), shootBtn]);
    box.appendChild(controls); box.appendChild(info); box.appendChild(status); box.appendChild(bar); box.appendChild(wrap);
    status.style.scrollMarginTop = '76px';
    var newBtn = el('button', { type: 'button', class: 'btn outline', text: ol ? 'Rematch' : 'New game', onclick: function () {
      if (ol && (!over || moving)) return;
      if (ol) { gameNo++; brk = 1 - brk; }
      newGame(); if (sync) sync.push(); } });
    box.appendChild(el('div', { class: 'btns' }, [newBtn]));
    var ctx = cv.getContext('2d');

    function resize() { scale = fitCanvas(cv, CW, CH, 215); }
    function rack() {
      balls = [{ n: 0, x: W / 2, y: H * 0.76, vx: 0, vy: 0, in: false }];
      var order = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
      for (var i = order.length - 1; i > 0; i--) { var j = rand(i + 1), t = order[i]; order[i] = order[j]; order[j] = t; }
      // back corners: one solid, one stripe
      var solid = order.splice(order.findIndex(function (n) { return n < 8; }), 1)[0];
      var stripe = order.splice(order.findIndex(function (n) { return n > 8; }), 1)[0];
      var apexY = H * 0.27, k = 0;
      for (var row = 0; row < 5; row++) {
        for (var j2 = 0; j2 <= row; j2++) {
          var n;
          if (row === 2 && j2 === 1) n = 8;
          else if (row === 4 && j2 === 0) n = solid;
          else if (row === 4 && j2 === 4) n = stripe;
          else n = order[k++];
          balls.push({ n: n, x: W / 2 + (j2 - row / 2) * (2 * R + 0.6), y: apexY - row * (2 * R * 0.87 + 0.6), vx: 0, vy: 0, in: false });
        }
      }
    }
    function cue() { return balls[0]; }
    function name(i) { return players[i]; }
    function groupOf(n) { return n < 8 ? 'solids' : 'stripes'; }
    function remaining(g) { return balls.filter(function (b) { return !b.in && b.n !== 0 && b.n !== 8 && groupOf(b.n) === g; }).length; }
    function mine(i) { return groups ? groups[i] : null; }
    function isCpuTurn() { return mode === 'cpu' && cur === 1 && !over; }
    function myTurn() { return ol ? (ready && cur === ol.role && !over) : !isCpuTurn(); }

    function newGame() {
      clearTimeout(cpuTimer);
      players = ol ? [ol.role === 0 ? 'You' : ol.opp.n, ol.role === 1 ? 'You' : ol.opp.n] : mode === 'cpu' ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
      rack(); cur = ol ? brk : 0; groups = null; moving = false; over = false; aim = { x: 0, y: -1 }; shotNo = 0; winnerIdx = -1; lastMsg = ''; pending = null;
      if (ol) announce();
      else say(name(0) + (mode === 'cpu' ? ' break.' : ' breaks.'));
      resize(); updateInfo(); loop();
    }
    function announce() {
      // online status line, from this player's point of view
      if (!ready) { say('Waiting for ' + ol.opp.n + '…'); return; }
      if (over) {
        say(lastMsg + (winnerIdx === ol.role ? 'You win!' : ol.opp.n + ' wins.'));
        if (reported !== gameNo) { reported = gameNo; ol.report(winnerIdx === ol.role ? 'w' : 'l'); }
        return;
      }
      var opening = shotNo === 0 ? (cur === ol.role ? 'You break. ' : ol.opp.n + ' breaks. ') : '';
      say(lastMsg + opening + (shotNo === 0 ? '' : cur === ol.role ? 'Your turn.' : ol.opp.n + ' to play.'));
    }
    function say(t) { status.textContent = t; }
    function updateInfo() {
      var t = players.map(function (p, i) {
        var g = mine(i);
        return p + (g ? ' (' + g + ', ' + remaining(g) + ' left)' : '');
      });
      info.textContent = t.join(' · ');
      var canShoot = !moving && myTurn();
      shootBtn.disabled = !canShoot; power.disabled = !canShoot;
      newBtn.disabled = !!ol && (!over || moving || !ready);
    }

    // --- physics ---
    function step() {
      var SUB = 4, any = false, i, j, a, b2;
      for (var k = 0; k < SUB; k++) {
        for (i = 0; i < balls.length; i++) {
          a = balls[i]; if (a.in) continue;
          a.x += a.vx / SUB; a.y += a.vy / SUB;
          // pockets
          for (j = 0; j < 6; j++) {
            var p = POCKETS[j], dx = a.x - p[0], dy = a.y - p[1];
            if (dx * dx + dy * dy < p[2] * p[2]) { a.in = true; a.vx = a.vy = 0; shot.potted.push(a.n); break; }
          }
          if (a.in) continue;
          // cushions
          if (a.x < R) { a.x = R; a.vx = -a.vx * 0.78; }
          if (a.x > W - R) { a.x = W - R; a.vx = -a.vx * 0.78; }
          if (a.y < R) { a.y = R; a.vy = -a.vy * 0.78; }
          if (a.y > H - R) { a.y = H - R; a.vy = -a.vy * 0.78; }
        }
        for (i = 0; i < balls.length; i++) {
          a = balls[i]; if (a.in) continue;
          for (j = i + 1; j < balls.length; j++) {
            b2 = balls[j]; if (b2.in) continue;
            var dx2 = b2.x - a.x, dy2 = b2.y - a.y, d2 = dx2 * dx2 + dy2 * dy2;
            if (d2 < 4 * R * R && d2 > 0.0001) {
              var d = Math.sqrt(d2), nx = dx2 / d, ny = dy2 / d, ov = (2 * R - d) / 2;
              a.x -= nx * ov; a.y -= ny * ov; b2.x += nx * ov; b2.y += ny * ov;
              var vn = (a.vx - b2.vx) * nx + (a.vy - b2.vy) * ny;
              if (vn > 0) {
                vn *= 0.97;
                a.vx -= vn * nx; a.vy -= vn * ny; b2.vx += vn * nx; b2.vy += vn * ny;
                if (shot.first === null) { if (a.n === 0) shot.first = b2.n; else if (b2.n === 0) shot.first = a.n; }
              }
            }
          }
        }
      }
      for (i = 0; i < balls.length; i++) {
        a = balls[i]; if (a.in) continue;
        a.vx *= 0.9875; a.vy *= 0.9875;
        if (a.vx * a.vx + a.vy * a.vy < 0.0025) a.vx = a.vy = 0; else any = true;
      }
      return any;
    }
    function snap() { return balls.map(function (b) { return [b.n, b.x, b.y, b.in ? 1 : 0]; }); }
    function unsnap(a) { balls = a.map(function (q) { return { n: q[0], x: q[1], y: q[2], vx: 0, vy: 0, in: !!q[3] }; }); }
    function shoot(dir, pw, remote) {
      if (moving || over) return;
      if (ol && !remote && !myTurn()) return;
      dir = dir || aim;
      pw = pw || +power.value;
      if (ol) {
        byMe = !remote;
        if (byMe) ol.net.send('shot', { n: shotNo + 1, g: gameNo, pre: snap(), dir: dir, pw: pw });
      }
      var v = 1.2 + pw / 100 * 20.5;
      var c = cue(); c.vx = dir.x * v; c.vy = dir.y * v;
      shot = { potted: [], first: null };
      moving = true; updateInfo(); say('…');
    }
    function respotCue() {
      var c = cue(); c.in = false; c.vx = c.vy = 0; c.x = W / 2; c.y = H * 0.76;
      var tries = 0;
      while (balls.some(function (b) { return b !== c && !b.in && Math.hypot(b.x - c.x, b.y - c.y) < 2 * R + 1; }) && tries++ < 80) {
        c.x = R + Math.random() * (W - 2 * R); c.y = H * 0.6 + Math.random() * (H * 0.38);
      }
    }
    function endShot() {
      moving = false;
      if (ol && !byMe) {
        // the shooter's phone has the last word: wait for its result
        if (pending) { var q = pending; pending = null; applyState(q); }
        else { say('…'); updateInfo(); }
        return;
      }
      var p = shot.potted, scratch = p.indexOf(0) >= 0, other = 1 - cur, me = cur;
      var objPotted = p.filter(function (n) { return n !== 0 && n !== 8; });
      if (p.indexOf(8) >= 0) {
        var cleared = !!groups && remaining(groups[me]) === 0;
        over = true;
        var win = cleared && !scratch;
        var w = win ? me : other;
        if (ol) {
          winnerIdx = w; lastMsg = win ? oName(ol, me) + ' potted the 8. ' : 'The 8 went down too early' + (scratch ? ' (with the white)' : '') + '. ';
          if (scratch) respotCue();
          shotNo++; announce(); updateInfo(); sync.push(); return;
        }
        say(win ? name(me) + ' potted the 8. ' + (mode === 'cpu' ? (me === 0 ? 'You win!' : 'The computer wins.') : name(me) + ' wins!')
                : 'The 8 went down too early' + (scratch ? ' (with the white)' : '') + '. ' + (mode === 'cpu' ? (w === 0 ? 'You win!' : 'The computer wins.') : name(w) + ' wins!'));
        if (scratch) respotCue();
        updateInfo(); return;
      }
      if (!groups && objPotted.length && !scratch) {
        var g = groupOf(objPotted[0]);
        groups = []; groups[me] = g; groups[other] = g === 'solids' ? 'stripes' : 'solids';
      }
      var keep = false, msg;
      var foulNoHit = shot.first === null;
      var wrongFirst = groups && shot.first !== null && shot.first !== 8 && groupOf(shot.first) !== groups[me] && remaining(groups[me]) > 0;
      if (scratch) { respotCue(); msg = 'The white went in. '; }
      else if (foulNoHit) msg = 'No ball hit. ';
      else {
        keep = groups ? objPotted.some(function (n) { return groupOf(n) === groups[me]; }) : objPotted.length > 0;
        if (wrongFirst) { keep = false; msg = 'Foul: hit your own balls first. '; }
        else msg = keep ? 'Nice shot. ' : '';
      }
      if (!keep) cur = other;
      if (ol) { lastMsg = msg || ''; shotNo++; announce(); updateInfo(); sync.push(); return; }
      say(msg + (mode === 'cpu' ? (cur === 0 ? 'Your turn.' : 'Computer’s turn…') : name(cur) + ' to play.'));
      updateInfo();
      if (isCpuTurn()) cpuTimer = setTimeout(cpuShot, 900);
    }

    // --- computer player: picks a pot with the "ghost ball" method ---
    function clear(x1, y1, x2, y2, skip) {
      for (var i = 0; i < balls.length; i++) {
        var b = balls[i]; if (b.in || skip.indexOf(b) >= 0) continue;
        var dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy, t = L ? ((b.x - x1) * dx + (b.y - y1) * dy) / L : 0;
        t = Math.max(0, Math.min(1, t));
        if (Math.hypot(x1 + t * dx - b.x, y1 + t * dy - b.y) < 2 * R - 0.5) return false;
      }
      return true;
    }
    function cpuShot() {
      if (!isCpuTurn() || moving) return;
      var c = cue(), g = mine(1), best = null;
      var targets = balls.filter(function (b) {
        if (b.in || b.n === 0) return false;
        if (b.n === 8) return g && remaining(g) === 0;
        return !g || groupOf(b.n) === g;
      });
      targets.forEach(function (b) {
        POCKETS.forEach(function (p) {
          var px = p[0] + (p[0] === 0 ? 6 : p[0] === W ? -6 : 0), py = p[1] + (p[1] === 0 ? 6 : p[1] === H ? -6 : 0);
          var dx = px - b.x, dy = py - b.y, d2 = Math.hypot(dx, dy);
          var gx = b.x - dx / d2 * 2 * R, gy = b.y - dy / d2 * 2 * R;
          var ax = gx - c.x, ay = gy - c.y, d1 = Math.hypot(ax, ay);
          var cut = Math.acos(Math.max(-1, Math.min(1, (ax * dx + ay * dy) / (d1 * d2))));
          if (cut > 1.3) return;
          if (!clear(c.x, c.y, gx, gy, [c, b]) || !clear(b.x, b.y, px, py, [b])) return;
          var score = -d1 * 0.4 - d2 * 0.6 - cut * 260;
          if (!best || score > best.score) best = { score: score, x: ax / d1, y: ay / d1, pw: Math.min(95, 28 + (d1 + d2) / 12 + cut * 25) };
        });
      });
      if (!best) {
        var t = targets.sort(function (a, b) { return Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y); })[0] || balls.filter(function (b) { return !b.in && b.n; })[0];
        var dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy);
        best = { x: dx / d, y: dy / d, pw: 60 };
      }
      var err = (Math.random() - 0.5) * 0.045, cs = Math.cos(err), sn = Math.sin(err);
      aim = { x: best.x * cs - best.y * sn, y: best.x * sn + best.y * cs };
      setTimeout(function () { shoot(aim, best.pw); }, 600);
    }

    // --- aiming with the finger or mouse ---
    function toTable(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * CW - M, y: (e.clientY - r.top) / r.height * CH - M };
    }
    var dragging = false;
    function setAim(e) {
      var p = toTable(e), c = cue(), dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy);
      if (d > 3) aim = { x: dx / d, y: dy / d };
      sendAim();
    }
    function sendAim() {
      if (!ol || !myTurn() || moving) return;
      var now = Date.now();
      if (now - aimSent < 140) return;
      aimSent = now; ol.net.send('aim', { x: aim.x, y: aim.y, p: +power.value });
    }
    power.addEventListener('input', sendAim);
    cv.addEventListener('pointerdown', function (e) {
      if (moving || !myTurn()) return;
      dragging = true; cv.setPointerCapture(e.pointerId); setAim(e); e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) { if (dragging) { setAim(e); e.preventDefault(); } });
    cv.addEventListener('pointerup', function () { dragging = false; });
    cv.addEventListener('pointercancel', function () { dragging = false; });

    // --- drawing ---
    function rayHit(c, d) {
      var best = Infinity, hit = null;
      balls.forEach(function (b) {
        if (b.in || b === c) return;
        var fx = c.x - b.x, fy = c.y - b.y, B = fx * d.x + fy * d.y, C = fx * fx + fy * fy - 4 * R * R, disc = B * B - C;
        if (disc < 0) return;
        var t = -B - Math.sqrt(disc);
        if (t > 0 && t < best) { best = t; hit = b; }
      });
      var tw = Infinity;
      if (d.x > 0) tw = Math.min(tw, (W - R - c.x) / d.x); if (d.x < 0) tw = Math.min(tw, (R - c.x) / d.x);
      if (d.y > 0) tw = Math.min(tw, (H - R - c.y) / d.y); if (d.y < 0) tw = Math.min(tw, (R - c.y) / d.y);
      return hit && best < tw ? { t: best, b: hit } : { t: tw, b: null };
    }
    function drawBall(b) {
      var x = b.x + M, y = b.y + M;
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = b.n > 8 ? '#fff' : COLORS[b.n]; ctx.fill();
      if (b.n > 8) {
        ctx.save(); ctx.clip(); ctx.fillStyle = COLORS[b.n - 8]; ctx.fillRect(x - R, y - R * 0.55, 2 * R, R * 1.1); ctx.restore();
      }
      if (b.n > 0) {
        ctx.beginPath(); ctx.arc(x, y, R * 0.45, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.fillStyle = '#111'; ctx.font = '600 ' + (R * 0.62) + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(b.n), x, y + 0.5);
      }
      ctx.beginPath(); ctx.arc(x - R * 0.35, y - R * 0.35, R * 0.28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    }
    function render() {
      ctx.clearRect(0, 0, CW, CH);
      // wooden frame + cushions
      ctx.fillStyle = '#5a3a22'; roundRect(0, 0, CW, CH, 18); ctx.fill();
      ctx.fillStyle = '#1f6b43'; ctx.fillRect(M - 8, M - 8, W + 16, H + 16);
      ctx.fillStyle = '#2e7d4f'; ctx.fillRect(M, M, W, H);
      // head string and spot
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(M, M + H * 0.76); ctx.lineTo(M + W, M + H * 0.76); ctx.stroke();
      ctx.beginPath(); ctx.arc(M + W / 2, M + H * 0.27, 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      // diamonds
      ctx.fillStyle = '#e8d9b0';
      for (var i = 1; i < 4; i++) { [M / 2, CW - M / 2].forEach(function (x) { ctx.beginPath(); ctx.arc(x, M + H * i / 8, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, M + H * (i + 4) / 8, 2, 0, 7); ctx.fill(); }); }
      for (i = 1; i < 4; i++) { [M / 2, CH - M / 2].forEach(function (y) { ctx.beginPath(); ctx.arc(M + W * i / 4, y, 2, 0, 7); ctx.fill(); }); }
      POCKETS.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] + M, p[1] + M, p[2], 0, Math.PI * 2); ctx.fillStyle = '#0c0c0c'; ctx.fill(); });
      // aim guide
      var c = cue();
      if (!moving && !over && !c.in && ready) {
        var h = rayHit(c, aim), gx = c.x + aim.x * h.t, gy = c.y + aim.y * h.t;
        ctx.save();
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(c.x + M, c.y + M); ctx.lineTo(gx + M, gy + M); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(gx + M, gy + M, R, 0, Math.PI * 2); ctx.stroke();
        if (h.b) {
          var ox = h.b.x - gx, oy = h.b.y - gy, od = Math.hypot(ox, oy) || 1;
          ctx.strokeStyle = 'rgba(255,230,120,.9)';
          ctx.beginPath(); ctx.moveTo(h.b.x + M, h.b.y + M); ctx.lineTo(h.b.x + M + ox / od * 60, h.b.y + M + oy / od * 60); ctx.stroke();
        }
        // cue stick
        var pull = 14 + (+power.value) * 0.5;
        var sx = c.x - aim.x * (R + pull), sy = c.y - aim.y * (R + pull);
        ctx.strokeStyle = '#d9b77a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx + M, sy + M); ctx.lineTo(sx - aim.x * 230 + M, sy - aim.y * 230 + M); ctx.stroke();
        ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(sx + M, sy + M); ctx.lineTo(sx - aim.x * 8 + M, sy - aim.y * 8 + M); ctx.stroke();
        ctx.restore();
      }
      balls.forEach(function (b) { if (!b.in) drawBall(b); });
    }
    function roundRect(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function loop() {
      cancelAnimationFrame(raf);
      (function frameFn() {
        if (moving) { if (!step()) endShot(); }
        render();
        raf = requestAnimationFrame(frameFn);
      })();
    }
    function applyState(st) {
      unsnap(st.balls); cur = st.cur; groups = st.groups; over = st.over; shotNo = st.n; gameNo = st.g; brk = st.brk;
      lastMsg = st.m || ''; winnerIdx = st.w; ready = true;
      if (st.n === 0) aim = { x: 0, y: -1 };
      announce(); updateInfo();
    }
    if (ol) {
      sync = Sync(ol, function () { return { balls: snap(), cur: cur, groups: groups, over: over, n: shotNo, g: gameNo, brk: brk, m: lastMsg, w: winnerIdx }; },
        function (st) { if (moving) pending = st; else applyState(st); });
      ol.net.on(function (k, d) {
        if (!d) return;
        if (k === 'aim' && !moving && cur !== ol.role) { aim = { x: +d.x || 0, y: +d.y || -1 }; power.value = d.p; }
        else if (k === 'shot' && d.g === gameNo && d.n === shotNo + 1 && !moving && Array.isArray(d.pre)) {
          unsnap(d.pre); aim = d.dir; shoot(d.dir, d.pw, true);
        }
      });
      net = onlineFrame(box, ol, {
        ready: function () { ready = true; if (ol.role === 0 && !sync.has()) { newGame(); sync.push(); } else { sync.again(); announce(); updateInfo(); } },
        back: function () { if (!moving) sync.again(); },
        live: function () { return ready && !over && shotNo > 0; },
        end: function () { over = true; updateInfo(); }
      });
    }
    var onResize = function () { resize(); };
    window.addEventListener('resize', onResize);
    newGame();
    setTimeout(function () { status.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 450);
    return { stop: function () { cancelAnimationFrame(raf); clearTimeout(cpuTimer); window.removeEventListener('resize', onResize); },
      live: function () { return !!ol && ready && !over && shotNo > 0; }, net: net };
  }

  // =====================================================================
  // PENALTIES
  // =====================================================================
  function penalties(ol) {
    var box = frame('Penalties', 'Five shots each, then sudden death. Shooting: tap where you want the ball to go (the corners are hard to stop, but you might miss). Keeping goal: tap where you want to dive.');
    var mode = 'cpu';
    var W = 400, H = 300, GX1 = 62, GX2 = 338, GY1 = 58, GY2 = 192, SPOT = { x: 200, y: 272 };
    var kicks, phase, pendingTarget, anim = null, raf = 0, timers = [], players, result = '';
    // online: shooter and keeper choose at the same time, without seeing each other
    var ready = !ol, net = null, gameNo = 0, picks2 = {}, reported = -1;
    if (ol) mode = 'online';
    var controls = el('div', { class: 'pl-controls' }, [
      seg('Mode', [['cpu', 'Vs computer'], ['two', '2 players']], mode, function (v) { mode = v; newGame(); })
    ]);
    if (ol) controls.hidden = true;
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var board = el('div', { class: 'pl-pens' });
    var wrap = el('div', { class: 'pl-canvas' });
    var cv = el('canvas', { 'aria-label': 'Goal' });
    wrap.appendChild(cv);
    var passBtn = el('button', { type: 'button', class: 'btn pl-pass', text: 'Keeper ready', hidden: '' });
    box.appendChild(controls); box.appendChild(status); box.appendChild(board); box.appendChild(wrap);
    var newBtn = el('button', { type: 'button', class: 'btn outline', text: ol ? 'Rematch' : 'New game', onclick: function () {
      if (ol) { if (phase !== 'over' || !ready) return; gameNo++; ol.net.send('new', { g: gameNo }); }
      newGame(); } });
    box.appendChild(el('div', { class: 'btns' }, [passBtn, newBtn]));
    var ctx = cv.getContext('2d');
    function resize() { fitCanvas(cv, W, H, 300); render(); }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function shooter() { return kicks.length % 2; }        // 0 = player A, 1 = player B
    function tally(i) { return kicks.filter(function (k, n) { return n % 2 === i && k; }).length; }
    function taken(i) { return kicks.filter(function (k, n) { return n % 2 === i; }).length; }
    function decided() {
      var a = tally(0), b = tally(1), ta = taken(0), tb = taken(1);
      if (ta <= 5 && tb <= 5 && !(ta === 5 && tb === 5)) {
        if (a + (5 - ta) < b || b + (5 - tb) < a) return true;
        return false;
      }
      return ta === tb && a !== b;
    }
    function zoneCenter(z) { return { x: [107, 200, 293][z % 3], y: z < 3 ? 96 : 158 }; }
    function zoneAt(p) { var c = p.x < 146 ? 0 : p.x > 254 ? 2 : 1; return (p.y < 127 ? 0 : 3) + c; }
    function cpuTarget() {
      var miss = Math.random() < 0.1;
      var x = GX1 + 14 + Math.random() * (GX2 - GX1 - 28), y = GY1 + 12 + Math.random() * (GY2 - GY1 - 18);
      if (miss) { x = Math.random() < 0.5 ? GX1 - 14 - Math.random() * 20 : GX2 + 14 + Math.random() * 20; }
      return { x: x, y: y };
    }
    function humanShot(p) {
      // close to the frame = risky: the ball may drift wide or over
      var edge = Math.min(p.x - GX1, GX2 - p.x, p.y - GY1);
      var j = edge < 26 ? 16 : 7;
      return { x: p.x + (Math.random() - 0.5) * 2 * j, y: Math.min(GY2 - 4, p.y + (Math.random() - 0.5) * 2 * j) };
    }
    function names() {
      if (ol) return [ol.role === 0 ? 'You' : ol.opp.n, ol.role === 1 ? 'You' : ol.opp.n];
      return mode === 'cpu' ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
    }
    function choose(kind, v) {
      // kind 't' = where the shooter aims, 'd' = where the keeper dives
      var n = kicks.length, slot = picks2[n] = picks2[n] || {};
      if (slot[kind] !== undefined) return;
      slot[kind] = v;
      ol.net.send('pick', { g: gameNo, n: n, k: kind, v: v });
      phase = 'wait';
      status.textContent = 'Waiting for ' + ol.opp.n + '…';
      render(); resolve();
    }
    function resolve() {
      var n = kicks.length, slot = picks2[n];
      if (!slot || slot.t === undefined || slot.d === undefined || phase === 'anim' || phase === 'over') return;
      kick(slot.t, slot.d);
    }

    function prompt() {
      if (decided()) {
        var a = tally(0), b = tally(1), w = a > b ? 0 : 1;
        phase = 'over';
        if (ol) {
          status.textContent = a + '–' + b + '. ' + (w === ol.role ? 'You win the shoot-out!' : ol.opp.n + ' wins the shoot-out.');
          if (reported !== gameNo) { reported = gameNo; ol.report(w === ol.role ? 'w' : 'l'); }
          newBtn.disabled = false; drawBoard(); render(); return;
        }
        status.textContent = a + '–' + b + '. ' + (mode === 'cpu' ? (w === 0 ? 'You win the shoot-out!' : 'The computer wins the shoot-out.') : players[w] + ' wins the shoot-out!');
        drawBoard(); render(); return;
      }
      var sh = shooter(), sd = taken(0) >= 5 && taken(1) >= 5 && sh === 0 ? 'Sudden death. ' : '';
      if (ol) {
        newBtn.disabled = true;
        if (!ready) { phase = 'wait'; status.textContent = 'Waiting for ' + ol.opp.n + '…'; drawBoard(); render(); return; }
        var mine = picks2[kicks.length] || {};
        if (sh === ol.role) {
          phase = mine.t !== undefined ? 'wait' : 'aim';
          status.textContent = sd + (phase === 'wait' ? 'Waiting for ' + ol.opp.n + '…' : 'Your kick: tap where you want to shoot. ' + ol.opp.n + ' is in goal.');
        } else {
          phase = mine.d !== undefined ? 'wait' : 'dive';
          status.textContent = sd + (phase === 'wait' ? 'Waiting for ' + ol.opp.n + '…' : ol.opp.n + ' shoots. You’re in goal: tap where you want to dive.');
        }
        drawBoard(); render(); resolve(); return;
      }
      if (mode === 'cpu') {
        phase = sh === 0 ? 'aim' : 'dive';
        status.textContent = sd + (sh === 0 ? 'Your kick: tap where you want to shoot.' : 'You’re in goal: tap where you want to dive.');
      } else {
        phase = 'aim';
        status.textContent = sd + players[sh] + ' shoots: tap your spot. ' + players[1 - sh] + ', look away!';
      }
      drawBoard(); render();
    }
    function kick(target, dive) {
      var inGoal = target.x > GX1 + 4 && target.x < GX2 - 4 && target.y > GY1 + 4 && target.y < GY2;
      var kc = dive === -1 ? { x: 200, y: 140 } : zoneCenter(dive);
      var saved = inGoal && (dive === -1 ? Math.abs(target.x - 200) < 34 : Math.abs(target.x - kc.x) < 60 && Math.abs(target.y - kc.y) < 44);
      var goal = inGoal && !saved;
      phase = 'anim';
      anim = { t0: performance.now(), target: target, kc: kc, dive: dive, goal: goal };
      result = goal ? 'GOAL!' : saved ? 'SAVED!' : (target.y < GY1 ? 'OVER!' : 'WIDE!');
      (function tick() {
        render();
        if (performance.now() - anim.t0 < 1500) raf = requestAnimationFrame(tick);
        else { kicks.push(goal); anim = null; result = ''; prompt(); }
      })();
      var sh = shooter();
      if (ol) { status.textContent = (goal ? 'Goal for ' : saved ? 'Saved! No goal for ' : 'Missed! No goal for ') + (sh === ol.role ? 'you.' : ol.opp.n + '.'); return; }
      status.textContent = (goal ? 'Goal for ' : saved ? 'Saved! No goal for ' : 'Missed! No goal for ') + (mode === 'cpu' ? (sh === 0 ? 'you.' : 'the computer.') : players[sh] + '.');
    }
    function cpuDive() { return Math.random() < 0.12 ? -1 : rand(6); }

    cv.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect(), p = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
      if (ol) {
        if (phase === 'aim') choose('t', humanShot(p));
        else if (phase === 'dive') choose('d', zoneAt(p));
        return;
      }
      if (phase === 'aim') {
        if (mode === 'cpu') kick(humanShot(p), cpuDive());
        else {
          pendingTarget = humanShot(p); phase = 'pass';
          status.textContent = 'Spot chosen. Hand the phone to ' + players[1 - shooter()] + ', then tap “Keeper ready”.';
          passBtn.hidden = false; render();
        }
      } else if (phase === 'dive') {
        kick(cpuTarget(), zoneAt(p));
      } else if (phase === 'dive2') {
        kick(pendingTarget, zoneAt(p));
      }
    });
    passBtn.addEventListener('click', function () {
      passBtn.hidden = true; phase = 'dive2';
      status.textContent = players[1 - shooter()] + ', you’re in goal: tap where you want to dive.';
      render();
    });

    function drawBoard() {
      board.innerHTML = '';
      [0, 1].forEach(function (i) {
        var row = el('div', { class: 'pl-pen-row' }, [el('span', { text: players[i] + ' ' + tally(i) })]);
        var n = Math.max(5, taken(0), taken(1));
        for (var k = 0; k < n; k++) {
          var idx = k * 2 + i, v = kicks[idx];
          row.appendChild(el('i', { class: v === undefined ? '' : v ? 'g' : 'm', 'aria-hidden': 'true' }));
        }
        board.appendChild(row);
      });
    }
    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
    function render() {
      var t = anim ? (performance.now() - anim.t0) / 1000 : 0;
      ctx.clearRect(0, 0, W, H);
      // sky, stands, pitch
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#cfe3f1'); g.addColorStop(0.18, '#e9eef0'); g.addColorStop(0.19, '#3f8f5a'); g.addColorStop(1, '#2e7d4f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      for (var s = 0; s < 6; s++) ctx.fillRect(0, 57 + s * 42, W, 21);
      // net
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(GX1, GY1, GX2 - GX1, GY2 - GY1);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.7;
      for (var x = GX1; x <= GX2; x += 12) { ctx.beginPath(); ctx.moveTo(x, GY1); ctx.lineTo(x, GY2); ctx.stroke(); }
      for (var y = GY1; y <= GY2; y += 12) { ctx.beginPath(); ctx.moveTo(GX1, y); ctx.lineTo(GX2, y); ctx.stroke(); }
      // lines
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GY2); ctx.lineTo(W, GY2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(30, GY2); ctx.lineTo(10, H); ctx.moveTo(370, GY2); ctx.lineTo(390, H); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 2, 4, 2, 0, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      // goal frame
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(GX1, GY2); ctx.lineTo(GX1, GY1); ctx.lineTo(GX2, GY1); ctx.lineTo(GX2, GY2); ctx.stroke();
      // dive zones hint when keeping goal
      if (phase === 'dive' || phase === 'dive2') {
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(146, GY1); ctx.lineTo(146, GY2); ctx.moveTo(254, GY1); ctx.lineTo(254, GY2); ctx.moveTo(GX1, 127); ctx.lineTo(GX2, 127); ctx.stroke();
        ctx.restore();
      }
      // keeper
      var kp = { x: 200, y: 140, rot: 0 };
      if (anim) {
        var k = ease((t - 0.12) / 0.45);
        kp.x = 200 + (anim.kc.x - 200) * k; kp.y = 140 + (anim.kc.y - 140) * k;
        kp.rot = anim.dive === -1 ? 0 : (anim.kc.x - 200) / 93 * 1.1 * k;
      }
      drawKeeper(kp);
      // ball
      var b = { x: SPOT.x, y: SPOT.y, r: 11 };
      if (anim) {
        var bt = ease(t / 0.55);
        var tx = anim.target.x, ty = anim.target.y;
        b.x = SPOT.x + (tx - SPOT.x) * bt; b.y = SPOT.y + (ty - SPOT.y) * bt - Math.sin(bt * Math.PI) * 18; b.r = 11 - 4.5 * bt;
        if (!anim.goal && t > 0.55 && anim.dive !== null && result === 'SAVED!') { var bo = ease((t - 0.55) / 0.5); b.x += (b.x > 200 ? 1 : -1) * 50 * bo; b.y += 60 * bo; }
      }
      drawBall(b);
      if (result && t > 0.6) {
        ctx.save(); ctx.font = '700 44px Labrada, Georgia, serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(result, W / 2, 40 + 4);
        ctx.fillStyle = result === 'GOAL!' ? '#ffe27a' : '#fff'; ctx.fillText(result, W / 2, 40 + 4);
        ctx.restore();
      }
    }
    function drawKeeper(k) {
      ctx.save(); ctx.translate(k.x, k.y + 30); ctx.rotate(k.rot); ctx.translate(0, -30);
      ctx.fillStyle = '#1d1d1b';
      ctx.fillRect(-9, 18, 7, 26); ctx.fillRect(2, 18, 7, 26);               // legs
      ctx.fillStyle = '#e3b23c'; ctx.fillRect(-13, -12, 26, 32);             // shirt
      ctx.fillStyle = '#e3b23c'; ctx.fillRect(-30, -12, 17, 8); ctx.fillRect(13, -12, 17, 8); // arms
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-32, -8, 6, 0, 7); ctx.arc(32, -8, 6, 0, 7); ctx.fill(); // gloves
      ctx.fillStyle = '#c98d5e'; ctx.beginPath(); ctx.arc(0, -22, 10, 0, 7); ctx.fill(); // head
      ctx.restore();
    }
    function drawBall(b) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(b.x, b.y + b.r * 0.9, b.r * 0.9, b.r * 0.3, 0, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5, rr = b.r * 0.38; ctx[i ? 'lineTo' : 'moveTo'](b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    function newGame() {
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
      players = names(); kicks = []; anim = null; result = ''; pendingTarget = null; passBtn.hidden = true; picks2 = {};
      resize(); prompt();
    }
    if (ol) {
      ol.net.on(function (k, d) {
        if (!d) return;
        if (k === 'new' && d.g > gameNo) { gameNo = d.g; newGame(); }
        else if (k === 'pick' && d.g === gameNo && typeof d.n === 'number' && (d.k === 't' || d.k === 'd')) {
          // only the other player's role for that kick counts
          var oppShoots = (d.n % 2) !== ol.role;
          if ((d.k === 't') !== oppShoots) return;
          var slot = picks2[d.n] = picks2[d.n] || {};
          if (slot[d.k] === undefined) slot[d.k] = d.k === 't' ? { x: +d.v.x, y: +d.v.y } : +d.v;
          if (d.n === kicks.length) resolve();
        }
      });
      net = onlineFrame(box, ol, {
        ready: function () { ready = true; prompt(); },
        back: function () {
          // send my choice again in case it got lost
          var n = kicks.length, slot = picks2[n] || {}, mine = (n % 2) === ol.role ? 't' : 'd';
          if (slot[mine] !== undefined) ol.net.send('pick', { g: gameNo, n: n, k: mine, v: slot[mine] });
        },
        live: function () { return ready && phase !== 'over' && kicks.length > 0; },
        end: function () { phase = 'over'; render(); }
      });
    }
    var onResize = function () { resize(); };
    window.addEventListener('resize', onResize);
    newGame();
    return { stop: function () { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener('resize', onResize); },
      live: function () { return !!ol && ready && phase !== 'over' && kicks.length > 0; }, net: net };
  }

  // =====================================================================
  // UNO
  // =====================================================================
  function uno(ol) {
    var box = frame('UNO', 'Match the top card by colour or by symbol. First to empty their hand wins the round. Tap "UNO!" before playing your second-to-last card, or you draw 2.');
    var COLORS = ['r', 'y', 'g', 'b'];
    var CNAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' };
    var LABEL = { skip: '⊘', rev: '⇄', d2: '+2', w: '★', w4: '+4' };
    var VNAME = { skip: 'Skip', rev: 'Reverse', d2: 'Draw two', w: 'Wild', w4: 'Wild draw four' };
    var nCpu = 1, deck, pile, hands, turn, dir, color, over, unoCalled, drawnCard, timers = [], wins = [0, 0, 0, 0];
    // online: two people, the one who acts sends the whole table to the other
    var ME = ol ? ol.role : 0, ready = !ol, net = null, sync = null, round = 0, reported = -1, logOther = '';

    var controls = el('div', { class: 'pl-controls' }, [
      seg('Opponents', [[1, '1 computer'], [2, '2 computers'], [3, '3 computers']], nCpu, function (v) { nCpu = v; wins = [0, 0, 0, 0]; deal(); })
    ]);
    if (ol) controls.hidden = true;
    var opps = el('div', { class: 'uno-opps' });
    var table = el('div', { class: 'uno-table' });
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var hand = el('div', { class: 'uno-hand' });
    var unoBtn = el('button', { type: 'button', class: 'btn uno-call', text: 'UNO!', onclick: function () { unoCalled = true; unoBtn.disabled = true; say('UNO! Now play your card.'); } });
    var passBtn = el('button', { type: 'button', class: 'btn outline', text: 'Keep it and pass', onclick: function () {
      if (drawnCard && turn === ME) { drawnCard = null; logOther = ol ? ol.me.n + ' keeps the card and passes.' : ''; advance(1); push(); } } });
    var againBtn = el('button', { type: 'button', class: 'btn', text: 'New round', onclick: function () { if (ol) round++; deal(); push(); } });
    var acts = el('div', { class: 'btns uno-acts' }, [unoBtn, passBtn, againBtn]);
    var picker = el('div', { class: 'uno-picker', hidden: '' });
    var scoreLine = el('p', { class: 'pl-score' });
    [controls, opps, table, status, picker, hand, acts, scoreLine].forEach(function (n) { box.appendChild(n); });
    box.setAttribute('translate', 'no');
    status.setAttribute('translate', 'yes');

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function say(t) { status.textContent = t; }
    // v = whose screen the words are for
    function nameOf(p, v) {
      if (v === undefined) v = ME;
      if (p === v) return 'You';
      if (ol) return oName(ol, p);
      return nCpu === 1 ? 'The computer' : 'Computer ' + p;
    }
    function vb(p, v, verb) { return p === v ? verb : verb + 's'; }
    function N() { return ol ? 2 : nCpu + 1; }
    function push() { if (sync && ready) sync.push(); }
    function top() { return pile[pile.length - 1]; }
    function cardName(c) { return (c.c === 'w' ? '' : CNAME[c.c] + ' ') + (VNAME[c.v] || c.v); }

    function newDeck() {
      var d = [];
      COLORS.forEach(function (c) {
        d.push({ c: c, v: '0' });
        for (var k = 0; k < 2; k++) {
          for (var n = 1; n <= 9; n++) d.push({ c: c, v: String(n) });
          ['skip', 'rev', 'd2'].forEach(function (v) { d.push({ c: c, v: v }); });
        }
      });
      for (var i = 0; i < 4; i++) { d.push({ c: 'w', v: 'w' }); d.push({ c: 'w', v: 'w4' }); }
      return shuffle(d);
    }
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    function drawOne(p) {
      if (!deck.length) {
        var t = pile.pop();
        deck = shuffle(pile); pile = [t];
        if (!deck.length) return null;
      }
      var c = deck.pop();
      hands[p].push(c);
      return c;
    }
    function draw(p, n) { for (var i = 0; i < n; i++) drawOne(p); }
    function playable(c) { return c.c === 'w' || c.c === color || c.v === top().v; }

    function cardEl(c, tag) {
      var b = el(tag || 'span', { class: 'uno-card c-' + c.c + (c.v.length > 1 ? ' sym' : '') });
      b.appendChild(el('span', { class: 'uno-oval', text: LABEL[c.v] || c.v }));
      b.appendChild(el('i', { class: 'tl', text: LABEL[c.v] || c.v, 'aria-hidden': 'true' }));
      return b;
    }
    function sortHand(h) {
      var ord = { r: 0, y: 1, g: 2, b: 3, w: 4 }, vo = ['0','1','2','3','4','5','6','7','8','9','skip','rev','d2','w','w4'];
      h.sort(function (a, b) { return ord[a.c] - ord[b.c] || vo.indexOf(a.v) - vo.indexOf(b.v); });
    }

    function render() {
      opps.innerHTML = '';
      for (var p = 0; p < N(); p++) {
        if (p === ME) continue;
        var row = el('div', { class: 'uno-opp' + (turn === p && !over ? ' on' : '') });
        row.appendChild(el('b', { text: nameOf(p) }));
        var backs = el('span', { class: 'uno-backs' });
        for (var k = 0; k < Math.min(hands[p].length, 12); k++) backs.appendChild(el('i'));
        row.appendChild(backs);
        row.appendChild(el('span', { class: 'uno-count', text: hands[p].length + (hands[p].length === 1 ? ' card · UNO!' : ' cards') }));
        opps.appendChild(row);
      }
      table.innerHTML = '';
      var deckBtn = el('button', { type: 'button', class: 'uno-card uno-back uno-deck', 'aria-label': 'Draw a card' }, [el('span', { class: 'uno-oval', text: 'UNO' })]);
      deckBtn.addEventListener('click', humanDraw);
      deckBtn.disabled = over || turn !== ME || !!drawnCard || !ready;
      var t = cardEl(top());
      if (top().c === 'w') t.className += ' as-' + color;
      table.appendChild(el('div', { class: 'uno-slot' }, [deckBtn, el('small', { text: 'Draw' })]));
      table.appendChild(el('div', { class: 'uno-slot' }, [t, el('small', { text: 'Play on this' })]));
      table.appendChild(el('div', { class: 'uno-info' }, [
        el('span', { class: 'uno-dot d-' + color }), el('span', { text: CNAME[color] }),
        el('span', { class: 'uno-dir', text: dir === 1 ? '↻' : '↺', title: 'Direction of play' })
      ]));

      hand.innerHTML = '';
      sortHand(hands[ME]);
      hands[ME].forEach(function (c) {
        var b = cardEl(c, 'button');
        b.type = 'button';
        b.setAttribute('aria-label', cardName(c));
        var ok = ready && !over && turn === ME && playable(c) && (!drawnCard || c === drawnCard);
        if (turn === ME && !over) b.className += ok ? ' ok' : ' no';
        b.disabled = !ok;
        b.addEventListener('click', function () { humanPlay(c); });
        hand.appendChild(b);
      });
      unoBtn.hidden = over || turn !== ME || hands[ME].length !== 2 || !hands[ME].some(playable);
      unoBtn.disabled = unoCalled;
      passBtn.hidden = !drawnCard || over || turn !== ME;
      againBtn.hidden = !over || !ready;
      var parts = ['You ' + wins[ME]];
      for (var q = 0; q < N(); q++) if (q !== ME) parts.push((ol ? ol.opp.n + ' ' : nCpu === 1 ? 'Computer ' : 'C' + q + ' ') + wins[q]);
      scoreLine.textContent = 'Rounds won · ' + parts.join(' · ');
    }

    function advance(step) {
      turn = ((turn + dir * step) % N() + N()) % N();
      drawnCard = null;
      unoCalled = false;
      render();
      if (over) return;
      say(prompt());
      if (turn !== ME && !ol) later(cpuTurn, 750 + rand(350));
    }
    function prompt() {
      if (turn === ME) return hands[ME].some(playable) ? 'Your turn. Play a ' + CNAME[color].toLowerCase() + ' card or a matching symbol.' : 'Your turn. Nothing matches: tap the deck to draw.';
      return nameOf(turn) + ' is playing…';
    }

    function play(p, c, chosen) {
      var h = hands[p];
      h.splice(h.indexOf(c), 1);
      pile.push(c);
      color = c.c === 'w' ? chosen : c.c;
      var forgot = p === ME && h.length === 1 && !unoCalled;
      if (forgot) draw(p, 2);
      var nxt = ((p + dir) % N() + N()) % N();
      function words(v) {
        var m = nameOf(p, v) + ' ' + vb(p, v, 'play') + ' ' + cardName(c) + (c.c === 'w' ? ', colour ' + CNAME[color].toLowerCase() : '') + '.';
        if (forgot) m += p === v ? ' You forgot to say UNO: draw 2.' : ' Forgot to say UNO: draws 2.';
        else if (h.length === 1) m += ' UNO!';
        if (!h.length) return m;
        if (c.v === 'skip') m += ' ' + nameOf(nxt, v) + ' ' + vb(nxt, v, 'miss').replace('misss', 'misses') + ' a turn.';
        else if (c.v === 'rev') m += N() === 2 ? (p === v ? ' Play again.' : ' Plays again.') : ' Direction reversed.';
        else if (c.v === 'd2' || c.v === 'w4') m += ' ' + nameOf(nxt, v) + ' ' + vb(nxt, v, 'draw') + ' ' + (c.v === 'd2' ? 2 : 4) + ' and ' + (nxt === v ? 'miss' : 'misses') + ' a turn.';
        return m;
      }
      var msg = words(ME);
      if (ol) logOther = words(1 - ME);
      if (!h.length) {
        over = true; wins[p]++;
        render();
        say(msg + ' ' + (p === ME ? 'You win the round! 🎉' : nameOf(p) + ' wins the round.'));
        if (ol && reported !== round) { reported = round; ol.report(p === ME ? 'w' : 'l'); }
        return;
      }
      var step = 1;
      if (c.v === 'skip') step = 2;
      else if (c.v === 'rev') { dir = -dir; if (N() === 2) step = 2; }
      else if (c.v === 'd2' || c.v === 'w4') { draw(nxt, c.v === 'd2' ? 2 : 4); step = 2; }
      turn = p;
      advance(step);
      if (!over) say(msg + ' ' + status.textContent);
    }

    function humanPlay(c) {
      if (over || turn !== ME || !playable(c) || !ready) return;
      if (c.c === 'w') {
        picker.innerHTML = '';
        picker.appendChild(el('span', { text: 'Pick a colour:' }));
        COLORS.forEach(function (k) {
          picker.appendChild(el('button', { type: 'button', class: 'uno-dot big d-' + k, 'aria-label': CNAME[k], onclick: function () { picker.hidden = true; play(ME, c, k); push(); } }));
        });
        picker.hidden = false;
        say('Pick the next colour.');
        return;
      }
      play(ME, c); push();
    }
    function humanDraw() {
      if (over || turn !== ME || drawnCard || !ready) return;
      picker.hidden = true;
      var c = drawOne(ME);
      if (c && playable(c)) {
        drawnCard = c; render();
        say('You drew ' + cardName(c) + '. Play it, or keep it and pass.');
        if (ol) { logOther = ol.me.n + ' draws a card.'; push(); }
      } else {
        render();
        say('You drew ' + (c ? cardName(c) : 'nothing') + '. No match, turn passes.');
        if (ol) logOther = ol.me.n + ' draws a card and passes.';
        later(function () { advance(1); push(); }, 900);
      }
    }

    function bestColor(h) {
      var cnt = { r: 0, y: 0, g: 0, b: 0 };
      h.forEach(function (c) { if (c.c !== 'w') cnt[c.c]++; });
      var best = COLORS[rand(4)];
      COLORS.forEach(function (k) { if (cnt[k] > cnt[best]) best = k; });
      return best;
    }
    function cpuTurn() {
      if (over) return;
      var p = turn, h = hands[p];
      var nxt = ((p + dir) % N() + N()) % N();
      var danger = hands[nxt].length <= 2;
      var opts = h.filter(playable);
      if (!opts.length) {
        var c = drawOne(p);
        if (c && playable(c)) opts = [c];
        else { render(); say(nameOf(p) + ' draws a card.'); later(function () { advance(1); }, 600); return; }
      }
      function score(c) {
        var s = 0;
        if (c.c === 'w') s = c.v === 'w4' ? (danger ? 60 : -20) : (danger ? 5 : -10);
        else {
          s = 10 + h.filter(function (x) { return x.c === c.c; }).length * 2;
          if (c.v === 'd2' || c.v === 'skip') s += danger ? 30 : 4;
          if (c.v === 'rev') s += danger ? 12 : 2;
          if (/^\d$/.test(c.v)) s += +c.v / 3;
        }
        return s + Math.random() * 3;
      }
      opts.sort(function (a, b) { return score(b) - score(a); });
      var pickC = opts[0];
      play(p, pickC, pickC.c === 'w' ? bestColor(h.filter(function (x) { return x !== pickC; })) : null);
    }

    function deal() {
      timers.forEach(clearTimeout); timers = [];
      picker.hidden = true;
      deck = newDeck(); hands = [];
      for (var p = 0; p < N(); p++) { hands.push([]); draw(p, 7); }
      var i = deck.length - 1;
      while (!/^\d$/.test(deck[i].v)) i--;
      pile = [deck.splice(i, 1)[0]];
      color = pile[0].c; dir = 1; over = false; drawnCard = null; unoCalled = false;
      turn = ol ? round % 2 : 0;
      logOther = 'New round.';
      render();
      if (!ready) { say('Waiting for ' + ol.opp.n + '…'); return; }
      if (turn !== ME) { say('New round. ' + prompt()); return; }
      say('New round. Your turn: play a ' + CNAME[color].toLowerCase() + ' card or a ' + top().v + '.');
      if (!hands[ME].some(playable)) say('New round. Nothing matches: tap the deck to draw.');
    }
    if (ol) {
      sync = Sync(ol, function () {
        return { deck: deck, pile: pile, hands: hands, turn: turn, dir: dir, color: color, over: over, wins: wins, round: round,
          dc: drawnCard ? hands[turn].indexOf(drawnCard) : -1, log: logOther };
      }, function (st) {
        timers.forEach(clearTimeout); timers = []; picker.hidden = true;
        deck = st.deck; pile = st.pile; hands = st.hands; turn = st.turn; dir = st.dir; color = st.color; over = st.over;
        wins = st.wins; round = st.round; unoCalled = false; ready = true;
        drawnCard = st.dc >= 0 && hands[turn] ? hands[turn][st.dc] : null;
        render();
        if (over) {
          var w = hands[0].length ? 1 : 0;
          say((st.log ? st.log + ' ' : '') + (w === ME ? 'You win the round! 🎉' : ol.opp.n + ' wins the round.'));
          if (reported !== round) { reported = round; ol.report(w === ME ? 'w' : 'l'); }
        } else say((st.log ? st.log + ' ' : '') + prompt());
      });
      net = onlineFrame(box, ol, {
        ready: function () { ready = true; if (ol.role === 0 && !sync.has()) { deal(); sync.push(); } else { sync.again(); render(); } },
        back: function () { sync.again(); },
        live: function () { return ready && !over; },
        end: function () { over = true; render(); }
      });
    }
    deal();
    return { stop: function () { timers.forEach(clearTimeout); }, live: function () { return !!ol && ready && !over; }, net: net };
  }

  // =====================================================================
  // LUDO
  // =====================================================================
  // Classic rules, like Ludo King: a 6 brings a token out and gives another roll,
  // three 6s in a row lose the turn, landing on a rival (except on a star or a
  // start square) sends it home and gives another roll, so does reaching home.
  // An exact roll is needed to finish. First to bring all four tokens home wins.
  function ludo(ol) {
    var box = frame('Ludo', 'Roll a 6 to bring a token out. Race it around the board and into the middle. Land on a rival to send it back home. Stars and start squares are safe. First to bring all four tokens home wins.');
    // colours in clockwise order: green (top left), yellow (top right), blue (bottom right), red (bottom left)
    var COL = [
      { n: 'Green', c: '#2e9e4f', d: '#1d6e35', l: '#dcf1e2' },
      { n: 'Yellow', c: '#f2b705', d: '#b78900', l: '#fdf1c7' },
      { n: 'Blue', c: '#1f78d8', d: '#14529a', l: '#d9e8fa' },
      { n: 'Red', c: '#e03a3a', d: '#a72323', l: '#fadada' }
    ];
    var START = [0, 13, 26, 39], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
    var BASE = [[0, 0], [9, 0], [9, 9], [0, 9]];
    var SPOT = [[2, 2], [4, 2], [2, 4], [4, 4]];
    var FIN = [[6.55, 7.5], [7.5, 6.55], [8.45, 7.5], [7.5, 8.45]];
    var LOOP = [], HOME = [[], [], [], []], i;
    for (i = 1; i <= 5; i++) LOOP.push([i, 6]);
    for (i = 5; i >= 0; i--) LOOP.push([6, i]);
    LOOP.push([7, 0]);
    for (i = 0; i <= 5; i++) LOOP.push([8, i]);
    for (i = 9; i <= 14; i++) LOOP.push([i, 6]);
    LOOP.push([14, 7]);
    for (i = 14; i >= 9; i--) LOOP.push([i, 8]);
    for (i = 9; i <= 14; i++) LOOP.push([8, i]);
    LOOP.push([7, 14]);
    for (i = 14; i >= 9; i--) LOOP.push([6, i]);
    for (i = 5; i >= 0; i--) LOOP.push([i, 8]);
    LOOP.push([0, 7]); LOOP.push([0, 6]);
    for (i = 1; i <= 5; i++) { HOME[0].push([i, 7]); HOME[1].push([7, i]); HOME[2].push([14 - i, 7]); HOME[3].push([7, 14 - i]); }

    var mode = 'cpu', nCpu = 1, nPl = 2;
    // online: 2 players (a challenge) or 3-4 (a Ludo table); player k plays seatsFor(n)[k]
    var PL = !ol ? null : ol.players || (ol.role === 0 ? [ol.me, ol.opp] : [ol.opp, ol.me]);
    var ME = ol ? seatsFor(PL.length)[ol.role] : 3, ROT = { 3: 0, 0: 3, 1: 2, 2: 1 }[ME], out = [];
    var seats, pos, turn, dice = 6, phase, sixes, winner, ev, again, mv = null, mvN = 0, rollN = 0, gameNo = 0;
    var wins = [0, 0, 0, 0], timers = [], anim = null, busy = false, dirty = true, raf = 0, queue = [];
    var ready = !ol, net = null, sync = null, reported = -1, gone = false;

    var controls = el('div', { class: 'pl-controls' });
    var cpuSeg = seg('Opponents', [[1, '1 computer'], [2, '2 computers'], [3, '3 computers']], nCpu, function (v) { nCpu = v; wins = [0, 0, 0, 0]; newGame(); });
    var plSeg = seg('Players', [[2, '2 players'], [3, '3 players'], [4, '4 players']], nPl, function (v) { nPl = v; wins = [0, 0, 0, 0]; newGame(); });
    plSeg.hidden = true;
    controls.appendChild(seg('Mode', [['cpu', 'Vs computer'], ['two', 'Friends, same phone']], mode, function (v) {
      mode = v; cpuSeg.hidden = v !== 'cpu'; plSeg.hidden = v === 'cpu'; wins = [0, 0, 0, 0]; newGame();
    }));
    controls.appendChild(cpuSeg); controls.appendChild(plSeg);
    if (ol) controls.hidden = true;
    var strip = el('div', { class: 'ludo-players', translate: 'no' });
    var wrap = el('div', { class: 'ludo-wrap' });
    var cv = el('canvas', { class: 'ludo-board', 'aria-label': 'Ludo board' });
    wrap.appendChild(cv);
    var die = el('button', { type: 'button', class: 'ludo-die', 'aria-label': 'Roll the die' });
    for (i = 0; i < 9; i++) die.appendChild(el('i'));
    var dieLab = el('small', { class: 'ludo-dlab' });
    var bar = el('div', { class: 'ludo-bar' }, [die, dieLab]);
    var status = el('p', { class: 'pl-status', 'aria-live': 'polite' });
    var againBtn = el('button', { type: 'button', class: 'btn', text: 'New game', onclick: function () { if (ol) { if (!ready || gone) return; gameNo++; } newGame(); push(); } });
    var acts = el('div', { class: 'btns' }, [againBtn]);
    var scoreLine = el('p', { class: 'pl-score' });
    [controls, strip, wrap, bar, status, acts, scoreLine].forEach(function (n) { box.appendChild(n); });
    var g = cv.getContext('2d');
    function fit() { fitCanvas(cv, 15, 15, 250); dirty = true; }
    fit();
    window.addEventListener('resize', fit);

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function push() { if (sync && ready) sync.push(); }
    function seatsFor(n) { return n === 2 ? [3, 1] : n === 3 ? [3, 0, 1] : [3, 0, 1, 2]; }
    function isHuman(c) { return ol ? c === ME : mode === 'two' || c === 3; }
    function canAct() { return ready && !gone && !anim && !busy && phase !== 'over' && phase !== 'pass' && isHuman(turn); }
    function who(c) { return ol ? (c === ME ? 'You' : PL[seatsFor(PL.length).indexOf(c)].n) : mode === 'two' ? COL[c].n : (c === 3 ? 'You' : COL[c].n); }
    function vb(c, verb) { return who(c) === 'You' ? verb : verb + 's'; }
    function whose(c) { return who(c) === 'You' ? 'your' : who(c) + '’s'; }

    // ---------- rules ----------
    function loopOf(c, r) { return r >= 0 && r <= 50 ? (START[c] + r) % 52 : -1; }
    function isSafe(l) { return SAFE.indexOf(l) >= 0; }
    function target(c, t, d) {
      var r = pos[c][t];
      if (r < 0) return d === 6 ? 0 : null;
      return r + d > 56 ? null : r + d;
    }
    function movable(c, d) { var o = []; for (var t = 0; t < 4; t++) if (target(c, t, d) !== null) o.push(t); return o; }
    function victims(c, to) {
      var l = loopOf(c, to), out = [];
      if (l < 0 || isSafe(l)) return out;
      seats.forEach(function (o) {
        if (o === c) return;
        pos[o].forEach(function (r, t) { if (loopOf(o, r) === l) out.push([o, t, r]); });
      });
      return out;
    }
    function threat(c, l) {
      if (l < 0 || isSafe(l)) return 0;
      var n = 0;
      seats.forEach(function (o) {
        if (o === c) return;
        pos[o].forEach(function (r) {
          var lo = loopOf(o, r); if (lo < 0) return;
          var d = (l - lo + 52) % 52;
          if (d >= 1 && d <= 6 && r + d <= 50) n++;
        });
      });
      return n;
    }
    function cpuPick(c, d, opts) {
      var best = opts[0], bs = -1e9;
      opts.forEach(function (t) {
        var r = pos[c][t], to = target(c, t, d), s = to / 10 + Math.random() * 4;
        var lf = loopOf(c, r), lt = loopOf(c, to), caps = victims(c, to);
        if (to === 56) s += 120;
        if (r < 0) s += 55;
        if (caps.length) s += 85 + caps.reduce(function (m, v) { return Math.max(m, v[2]); }, 0) / 2;
        if (r <= 50 && to > 50) s += 35;
        if (lt >= 0 && isSafe(lt)) s += 18;
        s -= threat(c, lt) * 30;
        if (lf >= 0 && !isSafe(lf) && threat(c, lf)) s += 25;
        if (s > bs) { bs = s; best = t; }
      });
      return best;
    }

    // ---------- turns ----------
    function newGame() {
      timers.forEach(clearTimeout); timers = []; anim = null; busy = false; queue = [];
      seats = ol ? seatsFor(PL.length) : seatsFor(mode === 'cpu' ? nCpu + 1 : nPl);
      pos = [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
      turn = ol ? seats[gameNo % seats.length] : seats[0];
      if (out.indexOf(turn) >= 0) turn = following(turn);
      phase = 'roll'; sixes = 0; winner = -1; ev = null; again = false; mv = null;
      render(); step();
    }
    function nextTurn() {
      sixes = 0; again = false;
      turn = following(turn);
      phase = 'roll';
    }
    function following(c) {
      var k = seats.indexOf(c);
      for (var j = 1; j <= seats.length; j++) { var n = seats[(k + j) % seats.length]; if (out.indexOf(n) < 0) return n; }
      return c;
    }
    // a player left a Ludo table: their turns are skipped; the last one in wins
    function playerLeft(r) {
      var c = seatsFor(PL.length)[r];
      if (out.indexOf(c) < 0) out.push(c);
      if (phase === 'over' || !ready) { render(); return; }
      var act = seats.filter(function (x) { return out.indexOf(x) < 0; });
      if (act.length === 1) {
        timers.forEach(clearTimeout); timers = []; busy = false;
        winner = act[0]; phase = 'over'; wins[winner]++; ev = null;
        render(); overNow(); return;
      }
      if (turn === c && act[0] === ME && !anim) {
        timers.forEach(clearTimeout); timers = []; busy = false;
        nextTurn(); push();
      }
      render();
    }
    function doRoll() {
      if (phase !== 'roll' || winner >= 0 || busy || anim) return;
      busy = true; ev = null;
      var d = 1 + rand(6);
      rollN++;
      spin(d, function () { busy = false; afterRoll(d); });
      render();
    }
    function afterRoll(d) {
      dice = d;
      sixes = d === 6 ? sixes + 1 : 0;
      if (sixes === 3) { ev = { k: 'three', c: turn }; pass(); return; }
      var opts = movable(turn, d);
      if (!opts.length) {
        ev = { k: 'none', c: turn, d: d };
        if (d === 6) { again = true; phase = 'roll'; push(); render(); step(); }
        else pass();
        return;
      }
      phase = 'move'; again = false;
      push(); render();
      var same = opts.every(function (t) { return pos[turn][t] === pos[turn][opts[0]]; });
      if (!isHuman(turn)) { busy = true; later(function () { busy = false; doMove(cpuPick(turn, d, opts)); }, 550); }
      else if (opts.length === 1 || same) { busy = true; later(function () { busy = false; doMove(opts[0]); }, 380); }
    }
    function pass() {
      phase = 'pass'; push(); render();
      later(function () { nextTurn(); push(); render(); step(); }, 1100);
    }
    function doMove(t) {
      var c = turn, from = pos[c][t], to = target(c, t, dice);
      if (phase !== 'move' || to === null) return;
      var caps = victims(c, to);
      pos[c][t] = to;
      caps.forEach(function (v) { pos[v[0]][v[1]] = -1; });
      mvN++;
      mv = { n: mvN, c: c, t: t, from: from, to: to, caps: caps };
      ev = caps.length ? { k: 'cap', c: c, o: caps[0][0], n: caps.length } : to === 56 ? { k: 'home', c: c } : null;
      if (pos[c].every(function (r) { return r === 56; })) { winner = c; phase = 'over'; wins[c]++; }
      else if (dice === 6 || caps.length || to === 56) { phase = 'roll'; again = true; }
      else nextTurn();
      push();
      animate(mv, function () { render(); step(); if (queue.length) nextQ(); });
      render();
    }
    function step() {
      if (phase === 'over') { overNow(); return; }
      if (!ol && !isHuman(turn) && phase === 'roll' && !busy) { busy = true; later(function () { busy = false; doRoll(); }, 550); }
    }
    function overNow() {
      if (ol && reported !== gameNo && winner >= 0) { reported = gameNo; ol.report(winner === ME ? 'w' : 'l'); }
    }

    // ---------- the die ----------
    var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    function showDie(v) {
      Array.prototype.forEach.call(die.children, function (p, k) { p.style.visibility = PIPS[v].indexOf(k) >= 0 ? 'visible' : 'hidden'; });
    }
    function spin(v, cb) {
      die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll');
      var n = 0, iv = setInterval(function () {
        showDie(1 + rand(6));
        if (++n >= 7) { clearInterval(iv); showDie(v); if (cb) cb(); }
      }, 65);
      timers.push(iv);
    }
    die.addEventListener('click', function () { if (canAct() && phase === 'roll') doRoll(); });

    // ---------- words ----------
    function evText() {
      if (!ev) return '';
      if (ev.k === 'cap') return who(ev.c) + ' ' + vb(ev.c, 'send') + ' ' + (ev.n > 1 ? 'two of ' + whose(ev.o) + ' tokens' : whose(ev.o) + ' token') + ' back home!';
      if (ev.k === 'home') return who(ev.c) + ' ' + vb(ev.c, 'bring') + ' a token home!';
      if (ev.k === 'none') return who(ev.c) + ' rolled ' + ev.d + ': no move' + (ev.d === 6 ? '.' : ', turn passes.');
      if (ev.k === 'three') return who(ev.c) + ' rolled three 6s in a row: turn lost.';
      return '';
    }
    function promptText() {
      if (phase === 'over') return who(winner) === 'You' ? 'You win! 🎉' : who(winner) + ' wins the game.';
      if (!ready) return 'Waiting for ' + ol.opp.n + '…';
      if (phase === 'pass') return '';
      var mine = isHuman(turn), name = mode === 'two' && !ol ? COL[turn].n + ', ' : '';
      if (mine) {
        if (phase === 'roll') return (again ? name + 'roll again!' : name + (name ? 'your turn' : 'Your turn') + ': tap the die.').replace(/^./, function (x) { return x.toUpperCase(); });
        return (mode === 'two' && !ol ? COL[turn].n : 'You') + ' rolled ' + dice + '. Tap a glowing token.';
      }
      return phase === 'move' ? who(turn) + ' rolled ' + dice + '…' : who(turn) + (again ? ' rolls again…' : ' is playing…');
    }
    function render() {
      strip.innerHTML = '';
      seats.forEach(function (c) {
        var home = pos[c].filter(function (r) { return r === 56; }).length;
        var chip = el('span', { class: 'ludo-p' + (c === turn && phase !== 'over' ? ' on' : '') + (c === winner ? ' won' : '') + (out.indexOf(c) >= 0 ? ' out' : ''), style: '--pc:' + COL[c].c }, [
          el('i', { 'aria-hidden': 'true' }), el('b', { text: who(c) }), el('small', { text: home + '/4 home' })
        ]);
        strip.appendChild(chip);
      });
      die.style.setProperty('--dc', COL[turn].c);
      die.style.setProperty('--dd', COL[turn].d);
      var rollable = canAct() && phase === 'roll';
      die.disabled = !rollable;
      die.classList.toggle('go', rollable);
      dieLab.textContent = rollable ? 'Tap to roll' : phase === 'over' ? '' : isHuman(turn) && phase === 'move' ? 'Pick a token' : who(turn) === 'You' ? '' : who(turn) + '’s turn';
      status.textContent = [evText(), promptText()].filter(Boolean).join(' ');
      acts.style.display = phase !== 'over' || !ready || gone ? 'none' : '';
      var parts = seats.map(function (c) { return who(c) + ' ' + wins[c]; });
      scoreLine.textContent = 'Games won · ' + parts.join(' · ');
      dirty = true;
    }

    // ---------- drawing ----------
    function pt(c, r, t) {
      if (r < 0) return [BASE[c][0] + SPOT[t][0], BASE[c][1] + SPOT[t][1]];
      if (r <= 50) { var q = LOOP[(START[c] + r) % 52]; return [q[0] + .5, q[1] + .5]; }
      if (r <= 55) { var h = HOME[c][r - 51]; return [h[0] + .5, h[1] + .5]; }
      return FIN[c].slice();
    }
    function keyOf(c, r, t) { return r < 0 ? 'B' + c + t : r <= 50 ? 'L' + loopOf(c, r) : r <= 55 ? 'H' + c + r : 'F' + c; }
    function star(x, y, R) {
      g.beginPath();
      for (var k = 0; k < 10; k++) {
        var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * .45 : R;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath();
    }
    function rrect(x, y, w, h, r) {
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function cell(x, y, fill) {
      g.fillStyle = fill; g.fillRect(x, y, 1, 1);
      g.strokeRect(x, y, 1, 1);
    }
    function drawBoard() {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 15, 15);
      for (var c = 0; c < 4; c++) {
        var b = BASE[c], on = seats.indexOf(c) >= 0;
        g.fillStyle = on ? COL[c].c : '#cfd3cf'; g.fillRect(b[0], b[1], 6, 6);
        g.fillStyle = '#fff'; rrect(b[0] + .75, b[1] + .75, 4.5, 4.5, .4); g.fill();
        SPOT.forEach(function (s) {
          g.beginPath(); g.arc(b[0] + s[0], b[1] + s[1], .62, 0, 7);
          g.fillStyle = on ? COL[c].l : '#eef0ee'; g.fill();
          g.lineWidth = .06; g.strokeStyle = on ? COL[c].c : '#cfd3cf'; g.stroke();
        });
      }
      g.lineWidth = .035; g.strokeStyle = '#9ba49d';
      LOOP.forEach(function (q, l) {
        var s = START.indexOf(l);
        cell(q[0], q[1], s >= 0 ? COL[s].c : '#fff');
        if (isSafe(l)) {
          star(q[0] + .5, q[1] + .5, .36);
          if (s >= 0) { g.strokeStyle = '#fff'; g.lineWidth = .06; g.stroke(); g.lineWidth = .035; g.strokeStyle = '#9ba49d'; }
          else { g.fillStyle = '#d5dad6'; g.fill(); }
        }
      });
      HOME.forEach(function (h, c) { h.forEach(function (q) { cell(q[0], q[1], COL[c].c); }); });
      var tri = [[[6, 6], [6, 9]], [[6, 6], [9, 6]], [[9, 6], [9, 9]], [[6, 9], [9, 9]]];
      tri.forEach(function (p, c) {
        g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.lineTo(7.5, 7.5); g.closePath();
        g.fillStyle = COL[c].c; g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .03; g.stroke();
      });
      g.strokeStyle = '#2b2f2c'; g.lineWidth = .08; g.strokeRect(.04, .04, 14.92, 14.92);
    }
    function token(x, y, c, R, glow, ts) {
      if (glow) {
        var gr = R + .13 + .07 * Math.sin(ts / 170);
        g.beginPath(); g.arc(x, y, gr, 0, 7); g.lineWidth = .11; g.strokeStyle = '#fff'; g.stroke();
        g.beginPath(); g.arc(x, y, gr + .07, 0, 7); g.lineWidth = .045; g.strokeStyle = '#222'; g.stroke();
      }
      g.beginPath(); g.ellipse(x, y + R * .55, R * .9, R * .4, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill();
      g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = COL[c].c; g.fill();
      g.lineWidth = R * .16; g.strokeStyle = COL[c].d; g.stroke();
      g.beginPath(); g.arc(x, y, R * .55, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(x, y, R * .33, 0, 7); g.fillStyle = COL[c].c; g.fill();
      g.beginPath(); g.arc(x - R * .32, y - R * .38, R * .2, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    }
    var OFF = { 2: [[-.2, 0], [.2, 0]], 3: [[-.2, .14], [.2, .14], [0, -.2]], 4: [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]] };
    function draw(ts) {
      var S = cv.width / 15;
      g.setTransform(S, 0, 0, S, 0, 0);
      g.clearRect(0, 0, 15, 15);
      g.save();
      g.translate(7.5, 7.5); g.rotate(ROT * Math.PI / 2); g.translate(-7.5, -7.5);
      drawBoard();
      var glowing = phase === 'move' && canAct() ? movable(turn, dice) : [];
      var groups = {}, order = [];
      seats.forEach(function (c) {
        pos[c].forEach(function (r, t) {
          if (anim && anim.c === c && anim.t === t) return;
          if (anim) anim.caps.forEach(function (v) { if (v[0] === c && v[1] === t) r = v[2]; });
          var k = keyOf(c, r, t);
          if (!groups[k]) { groups[k] = []; order.push(k); }
          groups[k].push({ c: c, t: t, r: r });
        });
      });
      var late = [];
      order.forEach(function (k) {
        var grp = groups[k], n = grp.length, p = pt(grp[0].c, grp[0].r, grp[0].t);
        grp.sort(function (a, b) { return (a.c === turn) - (b.c === turn); });
        grp.forEach(function (o, j) {
          var R = k.charAt(0) === 'F' ? .2 : n > 1 ? .27 : .36, off = n > 1 ? OFF[Math.min(n, 4)][j % 4] : [0, 0];
          if (k.charAt(0) === 'F') off = [off[0] * .7, off[1] * .7];
          var item = [p[0] + off[0], p[1] + off[1], o.c, R, o.c === turn && glowing.indexOf(o.t) >= 0];
          if (item[4]) late.push(item); else token(item[0], item[1], item[2], item[3], false, ts);
        });
      });
      late.forEach(function (it) { token(it[0], it[1], it[2], it[3], true, ts); });
      if (anim) {
        var STEP = anim.path.length > 2 ? 150 : 260, el2 = ts - anim.t0, k2 = Math.min(Math.floor(el2 / STEP), anim.path.length - 2), f = Math.min(1, (el2 - k2 * STEP) / STEP);
        var a = pt(anim.c, anim.path[k2], anim.t), b = pt(anim.c, anim.path[k2 + 1], anim.t);
        token(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, anim.c, .38 * (1 + .25 * Math.sin(Math.PI * f)), false, ts);
      }
      g.restore();
    }
    function animate(m, cb) {
      var path = [];
      if (m.from < 0) path = [-1, 0];
      else for (var r = m.from; r <= m.to; r++) path.push(r);
      anim = { c: m.c, t: m.t, path: path, caps: m.caps || [], t0: 0, cb: cb };
      dirty = true;
    }
    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (anim) {
        if (!anim.t0) anim.t0 = ts;
        var STEP = anim.path.length > 2 ? 150 : 260;
        if (ts - anim.t0 >= STEP * (anim.path.length - 1)) {
          var cb = anim.cb; anim = null; dirty = true;
          if (cb) cb();
        }
      }
      var glow = phase === 'move' && canAct();
      if (!dirty && !anim && !glow) return;
      dirty = false;
      draw(ts);
    }
    raf = requestAnimationFrame(loop);

    cv.addEventListener('click', function (e) {
      if (!(canAct() && phase === 'move')) return;
      var rc = cv.getBoundingClientRect();
      var x = (e.clientX - rc.left) / rc.width * 15, y = (e.clientY - rc.top) / rc.height * 15;
      for (var k = 0; k < ROT; k++) { var nx = y; y = 15 - x; x = nx; }
      var opts = movable(turn, dice), best = -1, bd = .85;
      opts.forEach(function (t) {
        var p = pt(turn, pos[turn][t], t), d = Math.hypot(p[0] - x, p[1] - y);
        if (d < bd) { bd = d; best = t; }
      });
      if (best >= 0) doMove(best);
    });

    // ---------- online ----------
    function receive(st) {
      queue.push(st);
      if (!anim && queue.length === 1) nextQ();
    }
    function nextQ() {
      if (!queue.length) return;
      var st = queue[0];
      var newMove = st.mv && st.mv.n > mvN && pos, newRoll = st.rollN > rollN;
      timers.forEach(clearTimeout); timers = []; busy = false;
      seats = st.seats; pos = st.pos; turn = st.turn; dice = st.dice; phase = st.phase; sixes = st.sixes;
      winner = st.winner; ev = st.ev; again = st.again; mv = st.mv; mvN = st.mvN; rollN = st.rollN;
      wins = st.wins; ready = true;
      (Array.isArray(st.out) ? st.out : []).forEach(function (c) { if (out.indexOf(c) < 0 && seats.indexOf(c) >= 0) out.push(c); });
      if (st.gameNo !== gameNo) { gameNo = st.gameNo; anim = null; }
      var done = function () { queue.shift(); render(); if (phase === 'over') overNow(); nextQ(); };
      if (newRoll && !newMove) { showDie(dice); spin(dice); }
      if (newMove) { showDie(dice); animate(st.mv, done); render(); }
      else done();
    }
    if (ol) {
      sync = Sync(ol, function () {
        return { seats: seats, pos: pos, turn: turn, dice: dice, phase: phase, sixes: sixes, winner: winner, ev: ev, again: again,
          mv: mv, mvN: mvN, rollN: rollN, wins: wins, gameNo: gameNo, out: out };
      }, function (st) { if (st && Array.isArray(st.pos) && Array.isArray(st.seats)) receive(st); });
      net = (ol.group ? groupFrame : onlineFrame)(box, ol, {
        ready: function () { ready = true; if (ol.role === 0 && !sync.has()) { newGame(); sync.push(); } else { sync.again(); render(); } },
        back: function () { sync.again(); },
        live: function () { return ready && phase !== 'over'; },
        left: function (r) { if (ol.net.gone) gone = true; playerLeft(r); },
        end: function () { gone = true; timers.forEach(clearTimeout); render(); }
      });
    }
    showDie(6);
    newGame();
    return {
      stop: function () { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); cancelAnimationFrame(raf); window.removeEventListener('resize', fit); },
      live: function () { return !!ol && ready && !gone && phase !== 'over'; },
      net: net
    };
  }

  // Your choice, played with a free AI, lives in assets/choice.js (loaded before this file)
  function yourChoice() { return window.KBKChoice({ el: el, seg: seg, frame: frame }); }

  var GAMES = { chess: chess, tictactoe: ticTacToe, pool: pool, penalties: penalties, uno: uno, ludo: ludo };
  if (window.KBKChoice) GAMES.choice = yourChoice;
  window.KBKPlay = { open: open };
  var h = (location.hash || '').slice(1);
  if (GAMES[h]) open(h);
})();
