// The free AIs behind Literature, القرآن حكاية and تفسير القرآن: no account, no key, no credit.
// KBKAI.write({ prompt, short, lang, min, sacred, rounds, busy }) → Promise of a clean text.
//   prompt  the full request (any length)          short  the same in 990 characters at most (or none)
//   lang    'fr' | 'en' | 'ar': a text in another language, or mixed with one, is refused
//   sacred  true for the Quran: only the AIs that get the whole tafsir are used
//   rounds  how many times the whole list is tried  busy   called when everybody is busy and we wait
// Order: 1. Kilo Gateway, open models offered free (200 requests an hour per visitor, long prompts);
//        2. OVHcloud AI Endpoints, in Europe (a few requests per minute and per AI, 1000 characters);
//        3. Pollinations "classic" (one request at a time; never for the Quran nor in Arabic).
// The lists are read live, so an AI added or withdrawn needs no work here. When one is slow, a second
// starts beside it and the first good text wins. Tried for real on 29 Dec. 2026 from benkhalifa.tn's origin.
(function () {
  if (window.KBKAI) return;
  var KILO = 'https://api.kilo.ai/api/gateway', OVH = 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1';
  var POLL = 'https://text.pollinations.ai/openai';
  var SLOW = 25000, DEAD = 80000, WAIT = 20000;

  // Best storytellers first; a new version of the same family is picked up by itself
  var KILO_RANK = [/particle-\d/, /beam/, /deepseek/, /intellect/, /kimi|glm|minimax/, /qwen|mistral|gemma|llama|gpt-oss-120/, /nemotron.*(super|ultra)/];
  var KILO_KNOWN = ['particle-ai/particle-1:free', 'reflection/beam-contributor', 'prime-intellect/intellect-4:free', 'nvidia/nemotron-3.5-super-vl:free'];
  // Only big ones: the small AIs invent (one made up a whole family for The House of Ulloa)
  var OVH_RANK = [/deepseek/i, /qwen3\.\d-\d{3}b/i, /mistral-(small|medium|large)/i, /llama.*70b/i];
  var OVH_KNOWN = ['DeepSeek-V4.1-Flash-1017', 'Qwen3.5-397B-A17B', 'Mistral-Small-3.2-24B-Instruct-2506', 'Meta-Llama-3_3-70B-Instruct'];
  var NEVER = /guard|embed|transl|summar|tts|whisper|ocr|cod(e|er|ex)\b|image|lyria|music|toolcall|stealth/i;

  var rest = {};      // AI → time before which it is left alone
  var needThink = {}; // AIs that refuse to answer without thinking first

  function getJSON(url, opt, ms, ctls) {
    var c = new AbortController(), timer = setTimeout(function () { c.abort(); }, ms);
    if (ctls) ctls.push(c);
    opt = opt || {};
    opt.signal = c.signal;
    return fetch(url, opt).then(function (r) {
      return r.text().then(function (b) {
        var j = null;
        try { j = JSON.parse(b); } catch (e) {}
        if (!r.ok || !j || j.error) { var er = new Error('http ' + r.status); er.status = r.status; er.body = b.slice(0, 300); throw er; }
        return j;
      });
    }).then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }
  function ranked(ids, rank) {
    function at(x) { for (var i = 0; i < rank.length; i++) if (rank[i].test(x)) return i; return -1; }
    return ids.filter(function (x) { return at(x) > -1 && !NEVER.test(x); }).sort(function (a, b) { return at(a) - at(b); });
  }

  // The two lists, read once per page
  var listP = null;
  function lists() {
    if (listP) return listP;
    var k = getJSON(KILO + '/models', null, 7000).then(function (j) {
      return ranked(j.data.filter(function (m) { return m.isFree === true; }).map(function (m) { return m.id; }), KILO_RANK);
    }).catch(function () { return []; });
    var o = getJSON(OVH + '/models', null, 7000).then(function (j) {
      return ranked(j.data.filter(function (m) { return m.max_completion_tokens > 0; }).map(function (m) { return m.id; }), OVH_RANK);
    }).catch(function () { return []; });
    return (listP = Promise.all([k, o]).then(function (r) { return { kilo: r[0].length ? r[0] : KILO_KNOWN, ovh: r[1].length ? r[1] : OVH_KNOWN }; }));
  }

  function clean(t) {
    return String(t || '').replace(/^[\s\S]*<\/think>/, '').replace(/\r/g, '').replace(/\*\*|__/g, '').trim();
  }
  function count(t, re) { return (t.match(re) || []).length; }
  // Why a text can't be shown ('' = fine)
  function problem(t, q) {
    if (t.length < (q.min || 200)) return 'short';
    if (t.length < 700 && /^\W*(i('m| am)? (sorry|unable)|i can(no|')t|as an ai|je suis désolé|désolé|je ne peux pas|عذر[ًا]|آسف|لا أستطيع)/i.test(t)) return 'refusal';
    if (/[\u0400-\u04ff\u0900-\u0dff\u0e00-\u0e7f\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(t)) return 'mixed';
    // an AI going round in circles writes the same paragraphs again
    var ps = t.split(/\n+/).filter(function (x) { return x.length > 60; }), seen = {}, twice = 0;
    ps.forEach(function (x) { if (seen[x]) twice++; seen[x] = 1; });
    if (twice > 1) return 'loop';
    var ar = count(t, /[\u0621-\u064a]/g), la = count(t, /[a-zà-ÿœ]/gi), en = count(t, /\b(the|and|was|were|with|his|they|that|from)\b/gi);
    var fr = count(t, /\b(le|la|les|des|une|est|dans|qui|pour|avec|sur|il|elle)\b/gi);
    if (q.lang === 'ar') return la > 12 && la > ar * 0.01 ? 'mixed' : ar < 60 ? 'language' : '';
    if (ar > la * (q.sacred ? 0.25 : 0.01)) return 'mixed';
    if (q.lang === 'fr') return fr <= en * 4 ? 'language' : '';
    return en <= fr * 2 ? 'language' : '';
  }

  function post(url, model, text, extra, ctls) {
    var body = { model: model, messages: [{ role: 'user', content: text }], max_tokens: 4000 };
    for (var k in extra) body[k] = extra[k];
    return getJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, DEAD, ctls);
  }
  function pause(id, ms) { rest[id] = Date.now() + ms; }

  // One request to one AI
  function one(who, q, ctls) {
    var id = who.id, p;
    if (who.at === 'kilo') {
      p = post(KILO + '/chat/completions', id, q.prompt, { reasoning: needThink[id] ? { effort: 'low' } : { enabled: false } }, ctls)
        .catch(function (e) {
          if (e.status !== 400 || needThink[id] || !/reasoning/i.test(e.body || '')) throw e;
          needThink[id] = true;
          return post(KILO + '/chat/completions', id, q.prompt, { reasoning: { effort: 'low' } }, ctls);
        });
    } else if (who.at === 'ovh') {
      pause(id, 65000);
      p = post(OVH + '/chat/completions', id, q.short, /deepseek|qwen3\.|gemma|gpt-oss/i.test(id) ? { reasoning_effort: 'none' } : {}, ctls);
    } else {
      pause(id, 46000);
      p = post(POLL, id, q.short, {}, ctls);
    }
    return p.then(function (j) {
      var ch = j.choices && j.choices[0], t = clean(ch && ch.message && ch.message.content);
      if (ch && ch.finish_reason === 'length') t = t.slice(0, Math.max(t.lastIndexOf('.'), t.lastIndexOf('!'), t.lastIndexOf('؟'), t.lastIndexOf('?')) + 1);
      if (q.lang === 'ar') t = t.replace(/\s*[(（][^()\u0600-\u06ff]*[a-z][^()\u0600-\u06ff]*[)）]/gi, ''); // names repeated in Latin letters
      var bad = problem(t, q);
      if (bad) { pause(id, who.at === 'kilo' ? 3000 : 60000); throw new Error(bad); }
      return t;
    }).catch(function (e) {
      if (e.status === 429) pause(id, who.at === 'kilo' ? 6000 : 120000);
      else if (e.status) pause(id, 600000);
      else if (!(rest[id] > Date.now())) pause(id, 60000);
      throw e;
    });
  }

  // Everybody in turn; when the one at work is slow, the next one starts too. First good text wins.
  function round(order, q) {
    return new Promise(function (ok, ko) {
      var i = 0, live = 0, done = false, timer = 0, ctls = [];
      function go() {
        clearTimeout(timer);
        if (done) return;
        while (i < order.length && rest[order[i].id] > Date.now()) {
          // second chance for the best ones: a few seconds are worth waiting
          var ms = rest[order[i].id] - Date.now();
          if (order[i].again && ms < 9000) { timer = setTimeout(go, ms + 50); return; }
          i++;
        }
        if (i >= order.length) { if (!live) { done = true; ko(new Error('busy')); } return; }
        var who = order[i++];
        live++;
        one(who, q, ctls).then(function (t) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          ctls.forEach(function (c) { try { c.abort(); } catch (e) {} });
          try { console.info('[free-ai]', who.at, who.id, t.length); } catch (e) {}
          ok(t);
        }, function (e) {
          live--;
          if (!done) try { console.info('[free-ai] no:', who.at, who.id, e.message); } catch (x) {}
          go();
        });
        if (live < 3) timer = setTimeout(go, SLOW);
      }
      go();
    });
  }

  function write(q) {
    return lists().then(function (l) {
      var best = l.kilo.slice(0, 3), order = best.map(function (id) { return { at: 'kilo', id: id }; })
        .concat(best.map(function (id) { return { at: 'kilo', id: id, again: true }; }))
        .concat(l.kilo.slice(3).map(function (id) { return { at: 'kilo', id: id }; }));
      var short = q.short && q.short.length <= 990;
      if (short) {
        var ovh = l.ovh.filter(function (id) { return q.lang !== 'ar' || /deepseek|qwen/i.test(id); }).map(function (id) { return { at: 'ovh', id: id }; });
        // Arabic: DeepSeek writes it best, so it comes second
        if (q.lang === 'ar' && ovh.length) order.splice(1, 0, ovh.shift());
        order = order.concat(ovh);
      }
      if (short && !q.sacred && q.lang !== 'ar') order.push({ at: 'poll', id: 'openai-fast' });
      var left = q.rounds || 3;
      function again() {
        return round(order, q).catch(function (e) {
          if (--left <= 0) throw e;
          if (q.busy) q.busy();
          return new Promise(function (r) { setTimeout(r, WAIT); }).then(again);
        });
      }
      return again();
    });
  }
  window.KBKAI = { write: write, problem: problem, ready: lists };
})();
