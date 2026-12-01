// Can you? — ten brain games that run in the visitor's browser.
// Puzzles are generated on the spot (sequences, sums, sudoku, sliding tiles, Hanoi,
// memory) or fetched from free public APIs (Open Trivia DB, REST Countries,
// Free Dictionary). Nothing is stored on the site, nothing needs updating.
(function () {
  'use strict';
  var root = document.getElementById('canyou');
  if (!root) return;
  var stage = document.getElementById('cy-stage');
  var picks = Array.prototype.slice.call(root.querySelectorAll('[data-game]'));
  var cleanup = null;

  // ---------- helpers ----------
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
  function btn(text, fn, cls) { return el('button', { type: 'button', class: cls || 'btn', text: text, onclick: fn }); }
  function seg(label, options, value, onchange) {
    var box = el('div', { class: 'pl-seg', role: 'group', 'aria-label': label });
    var bs = options.map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': String(o[0] === value) });
      b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); onchange(o[0]); });
      box.appendChild(b); return b;
    });
    return box;
  }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function fetchJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  // Multiple-choice buttons. onpick(choice, button, allButtons)
  function choices(list, onpick) {
    var box = el('div', { class: 'cy-choices' });
    var bs = list.map(function (c) {
      var b = el('button', { type: 'button', class: 'cy-choice' });
      if (c && c.node) b.appendChild(c.node); else b.textContent = c.label !== undefined ? c.label : c;
      b.addEventListener('click', function () { if (box.dataset.done) return; box.dataset.done = '1'; onpick(c, b, bs); });
      box.appendChild(b); return b;
    });
    return box;
  }
  function mark(bs, isRight) { bs.forEach(function (b, i) { b.disabled = true; if (isRight(i)) b.classList.add('ok'); }); }

  var audio = null;
  function tone(freq, ms) {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.05);
    } catch (e) {}
  }

  // ---------- 1. Quiz (Open Trivia DB) ----------
  function quiz(box) {
    var cat = '9', diff = '', alive = true;
    var CATS = [['9', 'General'], ['17', 'Science'], ['23', 'History'], ['22', 'Geography'], ['18', 'Computers'], ['25', 'Art'], ['19', 'Maths']];
    var area = el('div');
    box.appendChild(el('div', { class: 'pl-controls' }, [
      seg('Topic', CATS, cat, function (v) { cat = v; }),
      seg('Level', [['', 'Any'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], diff, function (v) { diff = v; }),
      btn('Start 10 questions', load)
    ]));
    box.appendChild(area);
    function load() {
      area.innerHTML = '<p class="pl-status">Fetching questions…</p>';
      var url = 'https://opentdb.com/api.php?amount=10&type=multiple&encode=url3986&category=' + cat + (diff ? '&difficulty=' + diff : '');
      var tries = 0;
      (function get() {
        fetchJSON(url).then(function (d) {
          if (!alive) return;
          if (d.response_code === 5 && tries++ < 2) return setTimeout(get, 5200); // rate limit: wait and retry
          if (!d.results || !d.results.length) throw new Error('empty');
          play(d.results.map(function (q) {
            var dec = decodeURIComponent;
            return { q: dec(q.question), a: dec(q.correct_answer), opts: shuffle([q.correct_answer].concat(q.incorrect_answers).map(dec)), lvl: q.difficulty };
          }));
        }).catch(function () { if (alive) area.innerHTML = '<p class="pl-status">The question bank didn\'t answer. Try again in a few seconds.</p>'; });
      })();
    }
    function play(qs) {
      var i = 0, score = 0;
      (function next() {
        area.innerHTML = '';
        if (i >= qs.length) {
          area.appendChild(el('p', { class: 'pl-status', text: 'Score: ' + score + ' / ' + qs.length + (score >= 8 ? '. Impressive.' : score >= 5 ? '. Not bad at all.' : '. Every miss is something learned.') }));
          area.appendChild(btn('10 more', load));
          return;
        }
        var q = qs[i];
        area.appendChild(el('p', { class: 'pl-score', text: 'Question ' + (i + 1) + ' of ' + qs.length + ' · ' + q.lvl + ' · score ' + score }));
        area.appendChild(el('p', { class: 'cy-q', text: q.q }));
        var fb = el('p', { class: 'cy-fb' });
        area.appendChild(choices(q.opts, function (c, b, bs) {
          var right = c === q.a; if (right) score++; else b.classList.add('ko');
          mark(bs, function (k) { return q.opts[k] === q.a; });
          fb.textContent = right ? 'Right.' : 'The answer was: ' + q.a + '.';
          area.appendChild(btn(i + 1 < qs.length ? 'Next' : 'See my score', function () { i++; next(); }));
        }));
        area.appendChild(fb);
      })();
    }
    return function () { alive = false; };
  }

  // ---------- 2. Riddles ----------
  var RIDDLES = [
    ['What has keys but can\'t open a single lock?', ['piano', 'keyboard'], 'It makes music.'],
    ['The more you take, the more you leave behind. What are they?', ['footsteps', 'steps', 'footprints'], 'You make them when you walk.'],
    ['What has a neck but no head?', ['bottle'], 'You drink from it.'],
    ['What gets wetter the more it dries?', ['towel'], 'You use it after a shower.'],
    ['I speak without a mouth and hear without ears. I come alive with the wind. What am I?', ['echo'], 'Shout in a canyon.'],
    ['What can travel around the world while staying in a corner?', ['stamp', 'postage stamp'], 'Look at an envelope.'],
    ['What has many teeth but cannot bite?', ['comb', 'zipper', 'saw'], 'It lives in the bathroom.'],
    ['What comes once in a minute, twice in a moment, but never in a thousand years?', ['m', 'letter m', 'the letter m'], 'Look at the spelling.'],
    ['What has cities but no houses, forests but no trees, and water but no fish?', ['map'], 'You unfold it.'],
    ['What belongs to you, but other people use it more than you do?', ['name', 'your name'], 'People call you with it.'],
    ['What can you catch but not throw?', ['cold', 'a cold'], 'Achoo.'],
    ['What has one eye but cannot see?', ['needle'], 'It has a thread.'],
    ['The more of this there is, the less you see. What is it?', ['darkness', 'dark', 'fog'], 'Turn off the lights.'],
    ['What is full of holes but still holds water?', ['sponge'], 'It sits by the sink.'],
    ['What goes up but never comes down?', ['age', 'your age'], 'Every birthday.'],
    ['What breaks as soon as you say its name?', ['silence'], 'Shh.'],
    ['I have branches, but no fruit, trunk or leaves. What am I?', ['bank'], 'Money lives there.'],
    ['What runs, but never walks; has a mouth, but never talks; has a bed, but never sleeps?', ['river'], 'It flows to the sea.'],
    ['What can fill a room but takes up no space?', ['light', 'air', 'sound'], 'Flip a switch.'],
    ['What has hands but cannot clap?', ['clock', 'watch'], 'Tick tock.'],
    ['What has a head and a tail but no body?', ['coin'], 'Flip it.'],
    ['What building has the most stories?', ['library'], 'Shh, people are reading.'],
    ['Forward I am heavy, backward I am not. What am I?', ['ton'], 'Read it backwards.'],
    ['What is always in front of you but can\'t be seen?', ['future', 'the future'], 'Tomorrow.'],
    ['What invention lets you look right through a wall?', ['window'], 'Glass.'],
    ['What can you keep after giving it to someone?', ['word', 'your word', 'promise'], 'Honour it.'],
    ['What has legs but doesn\'t walk?', ['table', 'chair'], 'You eat at it.'],
    ['A man pushes his car to a hotel and tells the owner he is bankrupt. Why?', ['monopoly'], 'It\'s a board game.'],
    ['What month of the year has 28 days?', ['all', 'all of them', 'every month', 'all months'], 'Think again: which months have at least 28?'],
    ['If you have me, you want to share me. If you share me, you no longer have me. What am I?', ['secret', 'a secret'], 'Don\'t tell anyone.'],
    ['What is so fragile that saying its name breaks it?', ['silence'], 'Quiet.'],
    ['I am an odd number. Take away a letter and I become even. What number am I?', ['seven', '7'], 'S-even.'],
    ['What can run but never gets tired, has no legs, and is always ahead of you in a race against time?', ['clock', 'time'], 'You check it on your wrist.'],
    ['What tastes better than it smells?', ['tongue', 'a tongue'], 'It\'s in your mouth.'],
    ['Where does today come before yesterday?', ['dictionary', 'in the dictionary'], 'Alphabetical order.'],
    ['What has 13 hearts but no other organs?', ['deck of cards', 'cards', 'a deck of cards', 'deck'], 'Shuffle it.']
  ];
  function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/^(a|an|the) /, '').trim(); }
  function riddles(box) {
    var order = shuffle(RIDDLES), i = 0, score = 0, seen = 0;
    var area = el('div'); box.appendChild(area);
    function next() {
      if (i >= order.length) { order = shuffle(RIDDLES); i = 0; }
      var r = order[i++], used = false;
      area.innerHTML = '';
      area.appendChild(el('p', { class: 'pl-score', text: 'Solved ' + score + ' of ' + seen }));
      area.appendChild(el('p', { class: 'cy-q', text: r[0] }));
      var inp = el('input', { type: 'text', class: 'cy-input', placeholder: 'Your answer', autocomplete: 'off', 'aria-label': 'Your answer' });
      var fb = el('p', { class: 'cy-fb' });
      var check = btn('Check', function () {
        var v = norm(inp.value);
        if (!v) return inp.focus();
        if (r[1].some(function (a) { return v === a || v.indexOf(a) > -1; })) { if (!used) score++; seen++; done('Yes! It\'s "' + r[1][0] + '".'); }
        else { fb.textContent = 'Not that. Try again, or ask for a hint.'; inp.select(); }
      });
      var hint = btn('Hint', function () { fb.textContent = 'Hint: ' + r[2]; used = true; }, 'btn ghost');
      var reveal = btn('Reveal', function () { seen++; done('The answer: ' + r[1][0] + '.'); }, 'btn ghost');
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check.click(); });
      function done(t) {
        fb.textContent = t; inp.disabled = true; check.disabled = hint.disabled = reveal.disabled = true;
        area.appendChild(btn('Next riddle', next));
      }
      area.appendChild(el('div', { class: 'cy-row' }, [inp, check]));
      area.appendChild(el('div', { class: 'cy-row' }, [hint, reveal]));
      area.appendChild(fb);
    }
    next();
  }

  // ---------- 3. Number sequences ----------
  var PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
  var SEQ = [
    function () { var a = ri(1, 30), d = ri(2, 12); return mk(function (n) { return a + n * d; }, 'Add ' + d + ' each time.', 1); },
    function () { var a = ri(40, 99), d = ri(3, 9); return mk(function (n) { return a - n * d; }, 'Subtract ' + d + ' each time.', 1); },
    function () { var a = ri(1, 4), r = ri(2, 3); return mk(function (n) { return a * Math.pow(r, n); }, 'Multiply by ' + r + ' each time.', 2); },
    function () { var k = ri(1, 6); return mk(function (n) { return (n + k) * (n + k); }, 'Square numbers: ' + k + '², ' + (k + 1) + '², ' + (k + 2) + '²…', 2); },
    function () { var k = ri(1, 3); return mk(function (n) { return Math.pow(n + k, 3); }, 'Cubes: ' + k + '³, ' + (k + 1) + '³…', 3); },
    function () { var a = ri(1, 5), b = ri(a, a + 5), s = [a, b]; for (var i = 2; i < 8; i++) s.push(s[i - 1] + s[i - 2]); return mk(function (n) { return s[n]; }, 'Each number is the sum of the two before it (like Fibonacci).', 3); },
    function () { var a = ri(1, 10), d = ri(1, 4); return mk(function (n) { return a + d * n * (n + 1) / 2; }, 'The gap grows by ' + d + ' each step (+' + d + ', +' + 2 * d + ', +' + 3 * d + '…).', 2); },
    function () { var s = ri(0, 8); return mk(function (n) { return PRIMES[s + n]; }, 'Prime numbers, in order.', 3); },
    function () { var a = ri(1, 5), c = ri(1, 3); return mk(function (n) { var x = a; for (var i = 0; i < n; i++) x = x * 2 + c; return x; }, 'Double, then add ' + c + '.', 3); },
    function () { var k = ri(1, 4); return mk(function (n) { var m = n + k; return m * (m + 1) / 2; }, 'Triangular numbers: add 1, 2, 3, 4… in turn.', 2); },
    function () { var a = ri(1, 9), b = ri(20, 40), d1 = ri(2, 5), d2 = ri(2, 5); return mk(function (n) { return n % 2 ? b - d2 * (n - 1) / 2 : a + d1 * n / 2; }, 'Two sequences woven together: one goes up by ' + d1 + ', the other down by ' + d2 + '.', 3); },
    function () { var a = ri(2, 6); return mk(function (n) { return n % 2 ? a * (n + 1) : a * (n + 1) + 1; }, 'Trick: odd positions are multiples of ' + a + ', even positions add 1 to them.', 3); }
  ];
  function mk(f, rule, lvl) { var s = []; for (var i = 0; i < 6; i++) s.push(f(i)); return { shown: s.slice(0, 5), ans: s[5], rule: rule, lvl: lvl }; }
  function sequences(box) {
    var score = 0, n = 0, streak = 0;
    var area = el('div'); box.appendChild(area);
    function next() {
      var maxL = streak >= 4 ? 3 : streak >= 2 ? 2 : 2, p;
      do { p = pick(SEQ)(); } while (p.lvl > maxL && Math.random() < 0.8);
      var a = p.ans, gap = Math.abs(p.shown[4] - p.shown[3]) || 2;
      var opts = [a];
      [a + 1, a - 1, a + gap, a - gap, a + 2, p.shown[4] + (p.shown[4] - p.shown[3]), a * 2, a + 10].forEach(function (x) { if (opts.length < 4 && x !== a && x > 0 && opts.indexOf(x) < 0 && Math.random() < .7) opts.push(x); });
      while (opts.length < 4) { var x = a + ri(-12, 12); if (x > 0 && opts.indexOf(x) < 0) opts.push(x); }
      opts = shuffle(opts);
      area.innerHTML = '';
      area.appendChild(el('p', { class: 'pl-score', text: 'Score ' + score + ' / ' + n + (streak > 1 ? ' · streak ' + streak : '') }));
      area.appendChild(el('p', { class: 'cy-seq', translate: 'no', text: p.shown.join('   ') + '   ?' }));
      var fb = el('p', { class: 'cy-fb' });
      area.appendChild(choices(opts.map(String), function (c, b, bs) {
        n++; var right = +c === a;
        if (right) { score++; streak++; } else { streak = 0; b.classList.add('ko'); }
        mark(bs, function (k) { return opts[k] === a; });
        fb.textContent = (right ? 'Correct. ' : 'It was ' + a + '. ') + p.rule;
        area.appendChild(btn('Next sequence', next));
      }));
      area.appendChild(fb);
    }
    next();
  }

  // ---------- 4. Mental math sprint ----------
  var TIPS = [
    'To multiply by 5, multiply by 10 and halve: 48 × 5 = 480 ÷ 2 = 240.',
    'To multiply a two-digit number by 11, add its digits and put the sum in the middle: 34 × 11 = 3(3+4)4 = 374.',
    'Squares ending in 5: take the first digit n, compute n × (n+1), then add 25: 65² = 6×7 = 42 → 4225.',
    'Subtract by adding up: 1000 − 637 → 637 + 3 = 640, + 60 = 700, + 300 = 1000. Answer 363.',
    'Multiply by 9 as × 10 minus one: 9 × 47 = 470 − 47 = 423.',
    'Split the hard part: 7 × 68 = 7 × 60 + 7 × 8 = 420 + 56 = 476.',
    'A number divides by 3 when its digits add up to a multiple of 3: 4,371 → 4+3+7+1 = 15, so yes.',
    'Percentages swap: 8% of 50 is the same as 50% of 8, which is 4.'
  ];
  function mental(box) {
    var area = el('div'), best = 0, timer = null;
    box.appendChild(area);
    function intro() {
      area.innerHTML = '';
      area.appendChild(el('p', { class: 'pl-intro', text: '60 seconds. As many sums as you can. It gets harder as you go.' }));
      if (best) area.appendChild(el('p', { class: 'pl-score', text: 'Your best today: ' + best }));
      area.appendChild(btn('Go', run));
    }
    function make(level) {
      var op = pick(level < 4 ? ['+', '−'] : level < 8 ? ['+', '−', '×'] : ['+', '−', '×', '÷']), a, b, r;
      var big = level < 4 ? 20 : level < 10 ? 60 : 120;
      if (op === '+') { a = ri(2, big); b = ri(2, big); r = a + b; }
      else if (op === '−') { a = ri(5, big); b = ri(1, a); r = a - b; }
      else if (op === '×') { a = ri(2, level < 12 ? 12 : 19); b = ri(2, 12); r = a * b; }
      else { b = ri(2, 12); r = ri(2, 12); a = b * r; }
      return { t: a + ' ' + op + ' ' + b, r: r };
    }
    function run() {
      var score = 0, left = 60, cur = make(0);
      area.innerHTML = '';
      var info = el('p', { class: 'pl-score', text: '60 s · score 0' });
      var q = el('p', { class: 'cy-big', translate: 'no', text: cur.t });
      var inp = el('input', { type: 'text', inputmode: 'numeric', class: 'cy-input cy-num', autocomplete: 'off', 'aria-label': 'Answer' });
      area.appendChild(info); area.appendChild(q); area.appendChild(inp);
      inp.focus();
      inp.addEventListener('input', function () {
        if (+inp.value === cur.r && inp.value !== '') {
          score++; cur = make(score); q.textContent = cur.t; inp.value = '';
          q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash');
          info.textContent = left + ' s · score ' + score;
        }
      });
      timer = setInterval(function () {
        left--; info.textContent = left + ' s · score ' + score;
        if (left <= 0) {
          clearInterval(timer); timer = null; best = Math.max(best, score);
          area.innerHTML = '';
          area.appendChild(el('p', { class: 'pl-status', text: 'Time! ' + score + ' correct answers.' }));
          area.appendChild(el('p', { class: 'cy-tip', text: 'Tip: ' + pick(TIPS) }));
          area.appendChild(btn('Again', run));
        }
      }, 1000);
    }
    intro();
    return function () { if (timer) clearInterval(timer); };
  }

  // ---------- 5. Five letters ----------
  var WORDS = ('about above actor adapt admit adult after again agent agree ahead alarm album alert alike alive allow alone along alter amber angel anger angle angry ankle apart apple apply arena argue arise armor array arrow aside asset audio avoid award aware bacon badge baker basic basin beach beard beast begin being below bench berry birth black blade blame blank blast blend bless blind block bloom board boast bonus boost booth brain brake brand brave bread break brick bride brief bring broad brush build bunch burst cabin cable camel candy canoe cargo carry catch cause chain chair chalk charm chart chase cheap check cheek chess chest chief child chill civic claim class clean clear clerk click cliff climb clock close cloud coach coast coral couch count court cover craft crane crash cream crisp crowd crown crust curve cycle daily dairy dance dealt death debut delay depth diary dirty dizzy dough draft drama dream dress drift drink drive eagle early earth eight elbow elder empty enjoy enter entry equal error essay event exact exist extra faint faith false fancy feast fence fever field fifth fight final flame flash fleet flesh float flock floor flour fluid focus force forge forum found frame fresh front frost fruit funny ghost giant given glass globe glory glove grace grade grain grand grant grape graph grass great green greet grief group guard guess guest guide habit happy harsh heart heavy hedge hello hinge honey honor horse hotel house human humor ideal image index inner input issue ivory jelly jewel joint judge juice knife knock label labor laser later laugh layer learn lemon level light limit linen liver local logic loose lucky lunar lunch magic major maple march match mayor medal metal minor mirth model money month moral motor mount mouse mouth movie music nerve never night noble noise north novel nurse ocean offer olive onion opera orbit order organ other outer owner paint panel paper party pasta patch peace peach pearl pedal phase phone photo piano pilot pitch place plain plane plant plate plaza point polar porch pound power press price pride prime print prize proof proud pupil queen quest quick quiet quote radar radio raise ranch range rapid raven reach react ready realm rebel relax reply rider ridge rifle right river roast robot rocky rough round route royal rural salad sauce scale scene scope score sense seven shade shake shape share shark sharp sheep shelf shell shift shine shirt shock shore short shout sight skill skirt slate sleep slice slide smart smile smoke snake solar solid solve sound south space spare spark speak spend spice spine spoon sport stage stair stamp stand start steam steel stick stone storm story stove straw strip study style sugar suite sunny sweet swift table taste teach thank theme thick thumb tiger title toast token tooth topic torch total touch tower trace track trade trail train treat trend trial tribe trick truck trust truth tulip uncle under union unity upper urban usage valid value vapor video vital vivid voice wagon waste watch water whale wheat wheel white whole woman world worth wrist write yield young youth zebra').split(' ');
  function word(box) {
    var area = el('div'); box.appendChild(area);
    var keyHandler = null;
    function start() {
      var target = pick(WORDS), row = 0, cur = '', over = false, state = {};
      area.innerHTML = '';
      area.appendChild(el('p', { class: 'pl-intro', text: 'Green: right letter, right place. Gold: in the word, elsewhere. Grey: not in the word.' }));
      var grid = el('div', { class: 'cy-wgrid', translate: 'no' }), cells = [];
      for (var r = 0; r < 6; r++) { cells.push([]); for (var c = 0; c < 5; c++) { var d = el('div', { class: 'cy-wcell' }); grid.appendChild(d); cells[r].push(d); } }
      var fb = el('p', { class: 'cy-fb' });
      var kb = el('div', { class: 'cy-kb', translate: 'no' }), keys = {};
      ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫'].forEach(function (line) {
        var rowEl = el('div');
        line.split('').forEach(function (k) {
          var b = el('button', { type: 'button', text: k === '⏎' ? 'Enter' : k, class: k.length && /[a-z]/.test(k) ? '' : 'wide' });
          b.addEventListener('click', function () { press(k); });
          keys[k] = b; rowEl.appendChild(b);
        });
        kb.appendChild(rowEl);
      });
      area.appendChild(grid); area.appendChild(fb); area.appendChild(kb);
      function paint() { for (var c = 0; c < 5; c++) cells[row][c].textContent = cur[c] || ''; }
      function press(k) {
        if (over) return;
        if (k === '⌫') { cur = cur.slice(0, -1); return paint(); }
        if (k === '⏎') return submit();
        if (/^[a-z]$/.test(k) && cur.length < 5) { cur += k; paint(); }
      }
      function submit() {
        if (cur.length < 5) { fb.textContent = 'Five letters, please.'; return; }
        fb.textContent = '';
        var res = ['x', 'x', 'x', 'x', 'x'], pool = target.split('');
        for (var i = 0; i < 5; i++) if (cur[i] === target[i]) { res[i] = 'g'; pool[i] = null; }
        for (var j = 0; j < 5; j++) if (res[j] !== 'g') { var p = pool.indexOf(cur[j]); if (p > -1) { res[j] = 'y'; pool[p] = null; } }
        res.forEach(function (s, i) {
          cells[row][i].classList.add(s);
          var k = cur[i], rank = { x: 0, y: 1, g: 2 };
          if (!state[k] || rank[s] > rank[state[k]]) { state[k] = s; keys[k].className = s; }
        });
        if (cur === target) return end(true);
        row++; cur = '';
        if (row >= 6) end(false);
      }
      function end(won) {
        over = true;
        fb.textContent = won ? 'Well done, in ' + (row + 1) + ' ' + (row ? 'tries' : 'try') + '!' : 'The word was "' + target.toUpperCase() + '".';
        var def = el('div', { class: 'cy-def', text: 'Looking up the meaning…' });
        area.insertBefore(def, kb);
        area.insertBefore(btn('New word', start), kb);
        fetchJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + target).then(function (d) {
          var m = d[0].meanings[0];
          def.innerHTML = '';
          def.appendChild(el('b', { text: target + ' ' }));
          def.appendChild(el('i', { text: '(' + m.partOfSpeech + ') ' }));
          def.appendChild(document.createTextNode(m.definitions[0].definition));
        }).catch(function () { def.textContent = ''; });
      }
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
      keyHandler = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
        var k = e.key.toLowerCase();
        if (k === 'enter') press('⏎'); else if (k === 'backspace') press('⌫'); else if (/^[a-z]$/.test(k)) press(k); else return;
        e.preventDefault();
      };
      document.addEventListener('keydown', keyHandler);
    }
    start();
    return function () { if (keyHandler) document.removeEventListener('keydown', keyHandler); };
  }

  // ---------- 6. Sudoku ----------
  function sudokuSolve(g, count) { // counts solutions up to `count`
    var n = 0;
    (function rec() {
      var best = -1, bestOpts = null;
      for (var i = 0; i < 81; i++) if (!g[i]) {
        var o = opts(g, i); if (!o.length) return;
        if (!bestOpts || o.length < bestOpts.length) { best = i; bestOpts = o; if (o.length === 1) break; }
      }
      if (best < 0) { n++; return; }
      for (var k = 0; k < bestOpts.length && n < count; k++) { g[best] = bestOpts[k]; rec(); }
      g[best] = 0;
    })();
    return n;
  }
  function opts(g, i) {
    var r = Math.floor(i / 9), c = i % 9, used = {};
    for (var k = 0; k < 9; k++) { used[g[r * 9 + k]] = 1; used[g[k * 9 + c]] = 1; }
    var br = r - r % 3, bc = c - c % 3;
    for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) used[g[(br + a) * 9 + bc + b]] = 1;
    var o = []; for (var v = 1; v <= 9; v++) if (!used[v]) o.push(v);
    return o;
  }
  function sudokuMake(holes) {
    var g = new Array(81).fill(0);
    (function fill(i) {
      if (i === 81) return true;
      var o = shuffle(opts(g, i));
      for (var k = 0; k < o.length; k++) { g[i] = o[k]; if (fill(i + 1)) return true; }
      g[i] = 0; return false;
    })(0);
    var sol = g.slice(), cells = shuffle(Array.from({ length: 81 }, function (_, i) { return i; })), removed = 0;
    for (var k = 0; k < 81 && removed < holes; k++) {
      var i = cells[k], keep = g[i]; g[i] = 0;
      if (sudokuSolve(g.slice(), 2) !== 1) g[i] = keep; else removed++;
    }
    return { puzzle: g, sol: sol };
  }
  function sudoku(box) {
    var level = 40, timer = null, area = el('div');
    box.appendChild(el('div', { class: 'pl-controls' }, [
      seg('Level', [[34, 'Easy'], [44, 'Medium'], [52, 'Hard']], 40, function (v) { level = v; }),
      btn('New grid', start)
    ]));
    box.appendChild(area);
    function start() {
      if (timer) clearInterval(timer);
      area.innerHTML = '<p class="pl-status">Building a grid with a single solution…</p>';
      setTimeout(function () {
        var s = sudokuMake(level), cur = s.puzzle.slice(), sel = -1, t0 = Date.now(), mistakes = 0;
        area.innerHTML = '';
        var info = el('p', { class: 'pl-score', text: '0:00' });
        var grid = el('div', { class: 'cy-sudoku', translate: 'no' }), cells = [];
        for (var i = 0; i < 81; i++) (function (i) {
          var b = el('button', { type: 'button', class: (s.puzzle[i] ? 'given' : '') + ((Math.floor(i / 9) % 3 === 2 && i < 72) ? ' bb' : '') + ((i % 9) % 3 === 2 && i % 9 !== 8 ? ' br' : ''), text: s.puzzle[i] || '' });
          b.addEventListener('click', function () { sel = i; paint(); });
          grid.appendChild(b); cells.push(b);
        })(i);
        var pad = el('div', { class: 'cy-pad', translate: 'no' });
        for (var v = 1; v <= 9; v++) (function (v) { pad.appendChild(el('button', { type: 'button', text: String(v), onclick: function () { put(v); } })); })(v);
        pad.appendChild(el('button', { type: 'button', text: '⌫', 'aria-label': 'Erase', onclick: function () { put(0); } }));
        var fb = el('p', { class: 'cy-fb' });
        area.appendChild(info); area.appendChild(grid); area.appendChild(pad); area.appendChild(fb);
        function put(v) {
          if (sel < 0 || s.puzzle[sel]) return;
          cur[sel] = v;
          if (v && v !== s.sol[sel]) mistakes++;
          paint();
          if (cur.every(function (x, k) { return x === s.sol[k]; })) {
            clearInterval(timer); timer = null;
            fb.textContent = 'Solved in ' + info.textContent + (mistakes ? ', with ' + mistakes + ' slip' + (mistakes > 1 ? 's' : '') + '.' : ', without a single mistake.');
          }
        }
        function paint() {
          var sv = sel >= 0 ? cur[sel] : 0;
          cells.forEach(function (b, k) {
            if (!s.puzzle[k]) b.textContent = cur[k] || '';
            var same = sel >= 0 && (Math.floor(k / 9) === Math.floor(sel / 9) || k % 9 === sel % 9 || (Math.floor(k / 27) === Math.floor(sel / 27) && Math.floor((k % 9) / 3) === Math.floor((sel % 9) / 3)));
            b.classList.toggle('zone', same && k !== sel);
            b.classList.toggle('sel', k === sel);
            b.classList.toggle('twin', !!sv && cur[k] === sv && k !== sel);
            b.classList.toggle('bad', !s.puzzle[k] && !!cur[k] && cur[k] !== s.sol[k]);
          });
        }
        document.addEventListener('keydown', key);
        function key(e) { if (!document.body.contains(grid)) return document.removeEventListener('keydown', key); if (/^[1-9]$/.test(e.key)) put(+e.key); else if (e.key === 'Backspace' || e.key === '0') put(0); }
        timer = setInterval(function () { var t = Math.floor((Date.now() - t0) / 1000); info.textContent = Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }, 1000);
      }, 30);
    }
    start();
    return function () { if (timer) clearInterval(timer); };
  }

  // ---------- 7. Memory (Simon) ----------
  function memory(box) {
    var NOTES = [329.6, 392, 440, 523.3], seq = [], step = 0, busy = true, best = 0, alive = true, tmo = [];
    var info = el('p', { class: 'pl-score', text: 'Watch, then repeat.' });
    var pads = el('div', { class: 'cy-simon' }), ps = [];
    for (var i = 0; i < 4; i++) (function (i) {
      var b = el('button', { type: 'button', class: 'p' + i, 'aria-label': 'Pad ' + (i + 1) });
      b.addEventListener('click', function () { press(i); });
      pads.appendChild(b); ps.push(b);
    })(i);
    var go = btn('Start', function () { seq = []; go.hidden = true; round(); });
    box.appendChild(info); box.appendChild(pads); box.appendChild(go);
    function later(f, ms) { tmo.push(setTimeout(function () { if (alive) f(); }, ms)); }
    function flash(i, ms) { ps[i].classList.add('on'); tone(NOTES[i], ms); later(function () { ps[i].classList.remove('on'); }, ms); }
    function round() {
      seq.push(ri(0, 3)); step = 0; busy = true;
      info.textContent = 'Level ' + seq.length + ' · watch';
      var sp = Math.max(260, 600 - seq.length * 25);
      seq.forEach(function (p, k) { later(function () { flash(p, sp * 0.7); }, 600 + k * sp); });
      later(function () { busy = false; info.textContent = 'Level ' + seq.length + ' · your turn'; }, 600 + seq.length * sp);
    }
    function press(i) {
      if (busy) return;
      flash(i, 220);
      if (i !== seq[step]) {
        busy = true; best = Math.max(best, seq.length - 1);
        info.textContent = 'Wrong pad. You remembered ' + (seq.length - 1) + ' in a row (best today: ' + best + '). Most people hold about 7 items in short-term memory.';
        go.textContent = 'Try again'; go.hidden = false; return;
      }
      step++;
      if (step === seq.length) { busy = true; later(round, 700); }
    }
    return function () { alive = false; tmo.forEach(clearTimeout); };
  }

  // ---------- 8. Sliding puzzle ----------
  function slider(box) {
    var size = 3, area = el('div');
    box.appendChild(el('div', { class: 'pl-controls' }, [seg('Size', [[3, '3 × 3'], [4, '4 × 4']], 3, function (v) { size = v; start(); })]));
    box.appendChild(area);
    function start() {
      var n = size * size, t = [], blank = n - 1, moves = 0;
      for (var i = 0; i < n; i++) t.push((i + 1) % n);
      for (var k = 0, last = -1; k < 300 * size; k++) { // shuffle with legal moves: always solvable
        var nb = around(blank).filter(function (x) { return x !== last; }), m = pick(nb);
        t[blank] = t[m]; t[m] = 0; last = blank; blank = m;
      }
      area.innerHTML = '';
      var info = el('p', { class: 'pl-score', text: 'Moves: 0' });
      var g = el('div', { class: 'cy-slide', translate: 'no', style: 'grid-template-columns:repeat(' + size + ',1fr)' });
      var fb = el('p', { class: 'cy-fb' });
      area.appendChild(info); area.appendChild(g); area.appendChild(fb); area.appendChild(btn('Shuffle', start, 'btn ghost'));
      function around(i) { var r = Math.floor(i / size), c = i % size, o = []; if (r) o.push(i - size); if (r < size - 1) o.push(i + size); if (c) o.push(i - 1); if (c < size - 1) o.push(i + 1); return o; }
      function draw() {
        g.innerHTML = '';
        t.forEach(function (v, i) {
          var b = el('button', { type: 'button', class: v ? '' : 'blank', text: v || '' });
          if (v) b.addEventListener('click', function () {
            if (around(i).indexOf(blank) < 0) return;
            t[blank] = v; t[i] = 0; blank = i; moves++; info.textContent = 'Moves: ' + moves; draw();
            if (t.every(function (x, k) { return x === (k + 1) % n; })) fb.textContent = 'Solved in ' + moves + ' moves! Fun fact: exactly half of all random 4×4 layouts can never be solved, which is why this puzzle is shuffled by real moves.';
          });
          g.appendChild(b);
        });
      }
      draw();
    }
    start();
  }

  // ---------- 9. Tower of Hanoi ----------
  function hanoi(box) {
    var discs = 4, area = el('div');
    box.appendChild(el('div', { class: 'pl-controls' }, [seg('Discs', [[3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']], 4, function (v) { discs = v; start(); })]));
    box.appendChild(area);
    function start() {
      var pegs = [[], [], []], sel = -1, moves = 0, min = Math.pow(2, discs) - 1;
      for (var d = discs; d >= 1; d--) pegs[0].push(d);
      area.innerHTML = '';
      area.appendChild(el('p', { class: 'pl-intro', text: 'Move the whole tower to the right-hand peg. One disc at a time, never a bigger disc on a smaller one. Tap a peg to lift its top disc, then tap where it goes.' }));
      var info = el('p', { class: 'pl-score' }), board = el('div', { class: 'cy-hanoi' }), fb = el('p', { class: 'cy-fb' });
      area.appendChild(info); area.appendChild(board); area.appendChild(fb); area.appendChild(btn('Restart', start, 'btn ghost'));
      function draw() {
        info.textContent = 'Moves: ' + moves + ' · best possible: ' + min;
        board.innerHTML = '';
        pegs.forEach(function (p, i) {
          var col = el('button', { type: 'button', class: 'peg' + (sel === i ? ' sel' : ''), 'aria-label': 'Peg ' + (i + 1) });
          p.forEach(function (d, k) {
            var lift = sel === i && k === p.length - 1;
            col.appendChild(el('span', { class: 'disc' + (lift ? ' up' : ''), style: 'width:' + (25 + 70 * d / discs) + '%;background:hsl(' + (140 + d * 26) + ',38%,' + (34 + d * 4) + '%)' }));
          });
          col.addEventListener('click', function () { tap(i); });
          board.appendChild(col);
        });
      }
      function tap(i) {
        if (sel < 0) { if (pegs[i].length) sel = i; return draw(); }
        if (i !== sel) {
          var d = pegs[sel][pegs[sel].length - 1], top = pegs[i][pegs[i].length - 1];
          if (top && top < d) { fb.textContent = 'A bigger disc can\'t go on a smaller one.'; sel = -1; return draw(); }
          pegs[i].push(pegs[sel].pop()); moves++; fb.textContent = '';
        }
        sel = -1; draw();
        if (pegs[2].length === discs) fb.textContent = (moves === min ? 'Perfect: ' + moves + ' moves, the minimum. ' : 'Done in ' + moves + ' moves (the minimum is ' + min + '). ') + 'The minimum is always 2ⁿ − 1: to move n discs, move n − 1 out of the way, move the biggest, then move the n − 1 back on top. That idea, solving a problem with a smaller copy of itself, is called recursion.';
      }
      draw();
    }
    start();
  }

  // ---------- 10. Flags & capitals (REST Countries) ----------
  var countries = null;
  function flags(box) {
    var mode = 'flag', alive = true, score = 0, n = 0, area = el('div');
    box.appendChild(el('div', { class: 'pl-controls' }, [seg('Mode', [['flag', 'Whose flag?'], ['capital', 'Capital city']], mode, function (v) { mode = v; next(); })]));
    box.appendChild(area);
    function load() {
      if (countries) return Promise.resolve(countries);
      return fetchJSON('https://restcountries.com/v3.1/all?fields=name,capital,flags,region,subregion,population,independent').then(function (d) {
        countries = d.filter(function (c) { return c.independent && c.capital && c.capital.length && c.flags && c.flags.svg; });
        return countries;
      });
    }
    function next() {
      area.innerHTML = '<p class="pl-status">Loading the world…</p>';
      load().then(function (all) {
        if (!alive) return;
        var pool = all.filter(function (c) { return c.population > 300000 || Math.random() < .3; });
        var right = pick(pool), opts = [right];
        var near = pool.filter(function (c) { return c.region === right.region && c !== right; });
        while (opts.length < 4) { var c = pick(near.length > 6 ? near : pool); if (opts.indexOf(c) < 0) opts.push(c); }
        opts = shuffle(opts);
        area.innerHTML = '';
        area.appendChild(el('p', { class: 'pl-score', text: 'Score ' + score + ' / ' + n }));
        if (mode === 'flag') area.appendChild(el('img', { class: 'cy-flag', src: right.flags.svg, alt: 'A national flag' }));
        else area.appendChild(el('p', { class: 'cy-q', text: 'What is the capital of ' + right.name.common + '?' }));
        var label = function (c) { return mode === 'flag' ? c.name.common : c.capital[0]; };
        var fb = el('div', { class: 'cy-fb' });
        area.appendChild(choices(opts.map(label), function (ch, b, bs) {
          n++; var ok = ch === label(right); if (ok) score++; else b.classList.add('ko');
          mark(bs, function (k) { return opts[k] === right; });
          fb.innerHTML = '';
          fb.appendChild(el('b', { text: (ok ? 'Right. ' : '') + right.name.common }));
          fb.appendChild(document.createTextNode(' · capital ' + right.capital[0] + ' · ' + (right.subregion || right.region) + ' · ' + fmt(right.population) + ' people'));
          if (mode === 'capital') fb.appendChild(el('img', { class: 'cy-flag small', src: right.flags.svg, alt: 'Flag of ' + right.name.common }));
          area.appendChild(btn('Next', next));
        }));
        area.appendChild(fb);
      }).catch(function () { if (alive) area.innerHTML = '<p class="pl-status">The countries database didn\'t answer. Try again in a moment.</p>'; });
    }
    next();
    return function () { alive = false; };
  }

  // ---------- picker ----------
  var GAMES = {
    quiz: ['Quiz', 'Ten questions from a bank of thousands, on the topic and level you pick.', quiz],
    riddles: ['Riddles', 'Classic riddles. Type your answer, ask for a hint if you\'re stuck.', riddles],
    sequences: ['Number sequences', 'Find the next number, the way IQ tests do. The rule is explained after each one.', sequences],
    mental: ['Mental math', 'A 60-second sprint, and a calculation trick at the end.', mental],
    word: ['Five letters', 'Find the hidden English word in six tries, then learn what it means.', word],
    sudoku: ['Sudoku', 'A fresh grid every time, with exactly one solution.', sudoku],
    memory: ['Memory', 'Repeat the sequence of lights and notes. It grows by one each round.', memory],
    slider: ['Sliding puzzle', 'Put the tiles back in order by sliding them into the gap.', slider],
    hanoi: ['Tower of Hanoi', 'The classic puzzle from 1883 that teaches recursion.', hanoi],
    flags: ['Flags & capitals', 'Every country in the world, with its flag, capital and population.', flags]
  };
  function open(key) {
    var g = GAMES[key]; if (!g) return;
    if (cleanup) { try { cleanup(); } catch (e) {} }
    picks.forEach(function (p) { p.setAttribute('aria-pressed', String(p.dataset.game === key)); });
    root.classList.add('playing');
    stage.hidden = false; stage.innerHTML = '';
    var box = el('div', { class: 'pl-game' });
    box.appendChild(el('div', { class: 'pl-head' }, [el('h2', { text: g[0] }), btn('All games', close, 'btn ghost pl-back')]));
    box.appendChild(el('p', { class: 'pl-intro', text: g[1] }));
    stage.appendChild(box);
    cleanup = g[2](box) || null;
    try { history.replaceState(null, '', '#' + key); } catch (e) {}
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function close() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    stage.hidden = true; stage.innerHTML = '';
    root.classList.remove('playing');
    picks.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  picks.forEach(function (p) { p.addEventListener('click', function () { open(p.dataset.game); }); });
  var h = location.hash.slice(1);
  if (GAMES[h]) open(h);
})();
