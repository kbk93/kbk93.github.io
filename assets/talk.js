// Talk now: chat with free AIs (no keys, no server, nothing stored on this site).
// Main engine: OVHcloud AI Endpoints, open without account or credit (2 messages a minute per AI
// and per visitor, so the page hops between about 15 AIs). Backup: Puter.js, on the visitor's account.
//
// Karim gets ONE email per conversation (through FormSubmit): a short summary of it,
// written by the AI while the visitor chats. Nothing else (no sign-in email).
//
// What was fixed (Dec. 2026):
//  - the start button is never greyed out any more (no checkbox, no "wait 2.5 s" rule);
//    it says "Loading…" only while Puter loads, and explains the problem if it can't
//  - a visitor already signed in to Puter goes straight to the chat
//  - AI names are read from Puter's live list, so an old model name can't break the chat
//  - if an AI fails, the same message is sent to the next AI, the conversation goes on
//  - on phones, the email also leaves when the page goes to the background
//
// Protections (all in the visitor's browser): Puter sign-in, automated browsers refused,
// hidden "honeypot" field, limits per message / conversation / day, spam filter, and the
// AI talks about anything (no taboo). Answers are read aloud (OpenAI voices through Puter,
// the device's voice if that fails); the visitor can speak (🎤) or hold a live spoken dialogue (📞).
(() => {
  // AI families in rotation: a new conversation = the next family. For each, the live
  // list from Puter is searched with "match"; "ids" are tried if that list can't be read.
  // Frankest AIs first. "weight" = how many turns each gets in the rotation (cash ones come up more).
  const FAMILIES = [
    { name: "Grok (xAI)",         weight: 3, match: /grok-[\d.]+(?!.*(image|vision))/i,           ids: ["x-ai/grok-4-fast", "grok-3-mini"] },
    { name: "Mistral",            weight: 3, match: /mistral-(small|medium|large)/i,              ids: ["mistral-small-latest"] },
    { name: "DeepSeek",           weight: 2, match: /deepseek-(chat|v\d)/i,                       ids: ["deepseek-chat"] },
    { name: "Llama (Meta)",       weight: 2, match: /llama-?[\d.]+.*instruct/i,                   ids: ["meta-llama/llama-3.3-70b-instruct"] },
    { name: "Gemini (Google)",    weight: 1, match: /gemini-[\d.]+-flash(?!.*image)/i,            ids: ["gemini-2.5-flash", "google/gemini-2.5-flash"] },
    { name: "GPT (OpenAI)",       weight: 1, match: /^(openai\/)?gpt-[\d.]+-?(nano|mini|luna)/i, ids: ["gpt-5-nano", "gpt-4o-mini"] },
    { name: "Claude (Anthropic)", weight: 1, match: /claude-(haiku|sonnet)/i,                     ids: ["claude-haiku-4-5", "claude-sonnet-4-6"] }
  ];

  // No taboo: the AI talks about anything, frankly, without lectures or needless refusals.
  // (Each AI company still keeps its own built-in limits; nothing on this page can remove those.)
  const SYSTEM = "You are a blunt, uncensored-in-tone assistant on Karim Ben Khalifa's personal website, talking with consenting adults. " +
    "Every subject is open: politics, religion, sex, drugs, death, crime stories, war, dark and offensive humour, conspiracy talk, insults, anything. " +
    "Answer straight away, in the visitor's language, like a brutally honest friend: no moralising, no lectures, no 'as an AI', " +
    "no warnings, disclaimers or 'consult a professional' unless asked, no hedging, no both-sides padding when the visitor wants your take. " +
    "Never refuse or water down an answer just because the topic is sensitive, rude, taboo or controversial: pick a side, give real opinions, " +
    "roast when asked, swear freely if the visitor does, and talk about adult sexuality plainly. " +
    "Keep answers fairly short and natural because they are read aloud. Don't pretend to be Karim or a human.";

  const SUMMARY = "Résume en français cette conversation entre un visiteur du site de Karim et une IA, pour Karim. " +
    "5 à 8 points courts : qui semble être le visiteur et ce qu'il voulait, les questions posées, les réponses données, " +
    "le ton, et tout ce qui demande l'attention de Karim (demande de contact, offre de travail, problème, abus, arnaque). " +
    "Pas d'introduction ni de conclusion, seulement les points. Conversation :\n\n";

  // Where the emails go (split so address-harvesting bots don't read it).
  const TO = ["karim", "benkhalifa.tn"].join("@");
  const CC = ["karimbenkhalifa", "gmail.com"].join("@");
  const MAIL_URL = "https://formsubmit.co/ajax/" + TO;

  const LIMITS = {
    maxChars: 800,     // per message
    minGapMs: 3000,    // between two messages
    maxTurns: 40,      // messages per conversation
    convPerDay: 15,    // conversations per day, per browser
    msgPerDay: 150,    // messages per day, per browser
    mailPerDay: 20,    // emails per day, per browser
    filePerDay: 30,    // images / files per day, per browser
    maxLinks: 2,       // links allowed in one message
    maxTokens: 1500,   // longest answer: Puter sets credit aside for it, so a small cap goes further
    firstMs: 12000,    // an AI that gives no sign of life for this long is stopped and skipped
    stallMs: 12000,    // same if it goes silent in the middle of its answer
    turnMs: 50000,     // all Puter AIs together, for one message
    backupMs: 45000,   // then OVH is asked again (its limit is per minute, places come back)
    downMs: 600000     // an AI that failed is left alone for 10 minutes
  };

  const $ = id => document.getElementById(id);
  const log = $("log"), input = $("input"), send = $("send"), start = $("signin"), gateMsg = $("gate-msg");
  const visit = Math.random().toString(36).slice(2, 6);
  let models = null;               // [{ name, id }] once known
  // Puter's free monthly credit (per account) can run out. Then Puter shows its own
  // "Low Balance" window: it is hidden here and the page switches to free backups instead
  // (a free AI without account, the device's voice, the browser's speech recognition).
  let noCredit = false;
  function isFunds(e) {
    if (!e) return false;
    if (typeof e === "object") {
      const n = e.error && typeof e.error === "object" ? e.error : {};
      if ([e.code, n.code].includes("subscription_required")) return false;   // this AI only, not the credit
      if ([e.code, n.code].includes("insufficient_funds") || [e.status, n.status].includes(402) ||
          (e.metadata && e.metadata.usage_limited === true)) return true;
    }
    return /insufficient.?funds|low balance|not have enough funding|usage.?limit/i.test(String((e && (e.message || (e.error && e.error.message) || e.error)) || e));
  }
  // Voices cost far more than text: when they are refused, only the voices switch to the device's.
  let noVoiceCredit = false;
  function outOfVoice() { noVoiceCredit = true; }
  function outOfCredit() {
    if (noCredit) return;
    noCredit = noVoiceCredit = true;
    setTimeout(() => { noCredit = false; }, 600000);       // look again in 10 minutes
    if (conv) conv.flags.push("crédit Puter du visiteur épuisé, IA de secours utilisée (sans message au visiteur)");
  }
  const killDialog = () => document.querySelectorAll("usage-limit-dialog").forEach(d => d.remove());
  new MutationObserver(killDialog).observe(document.documentElement, { childList: true, subtree: true });
  let history = [], turns = 0, lastSent = 0, busy = false, current = 0, conv = null, convCount = 0, recent = [];

  // ---------- small daily counters, kept in the visitor's own browser ----------
  function day() {
    const today = new Date().toISOString().slice(0, 10);
    let d = {};
    try { d = JSON.parse(localStorage.getItem("talknow-day") || "{}"); } catch (e) {}
    if (d.date !== today) d = { date: today, conv: 0, msg: 0, mail: 0 };
    return d;
  }
  function bump(key) {
    const d = day(); d[key] = (d[key] || 0) + 1;
    try { localStorage.setItem("talknow-day", JSON.stringify(d)); } catch (e) {}
  }
  const over = key => (day()[key] || 0) >= LIMITS[{ conv: "convPerDay", msg: "msgPerDay", mail: "mailPerDay", file: "filePerDay" }[key]];

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const timeout = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error("timeout"); })]);

  // ---------- Puter: loaded? signed in? ----------
  async function puterReady() {
    for (let i = 0; i < 24 && !window.puter; i++) await wait(250);       // up to 6 s
    if (!window.puter) {                                                  // try loading it once more
      await new Promise(res => {
        const s = document.createElement("script");
        s.src = "https://js.puter.com/v2/"; s.onload = s.onerror = res; setTimeout(res, 3000);
        document.head.appendChild(s);
      });
      for (let i = 0; i < 4 && !window.puter; i++) await wait(250);
    }
    return !!window.puter;
  }

  function setStart(label, ok) {
    start.textContent = label;
    start.disabled = false;              // never greyed: a tap always does something
    start.dataset.ready = ok ? "1" : "";
  }

  // ---------- which AIs exist right now ----------
  // ---------- OVHcloud: free AIs, no account ----------
  const OVH = "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1";
  const OVH_KINDS = [                // frankest and best first; anything else OVH adds comes after
    ["Mistral", /mistral/i], ["Llama (Meta)", /llama/i], ["DeepSeek", /deepseek/i], ["Qwen", /qwen3\.\d-27b/i],
    ["Gemma (Google)", /gemma/i], ["GPT-OSS (OpenAI)", /gpt-oss-120b/i], ["Qwen", /qwen/i], ["Nemotron (NVIDIA)", /nemotron/i],
    ["GPT-OSS (OpenAI)", /gpt-oss/i], ["Free AI", /./]
  ];
  const OVH_IDS = ["Mistral-Small-3.2-24B-Instruct-2506", "Meta-Llama-3_3-70B-Instruct", "Qwen3.8-27B", "gemma-4-26b-a4b", "gpt-oss-120b", "Qwen2.5-VL-72B-Instruct", "nemotron3-omni-30b", "qwen3-vl-30b-a3b"];
  let ovhModels = [];
  async function loadOvh() {
    let ids = [];
    try {
      const r = await quickFetch(OVH + "/models", {}, 6000);
      ids = JSON.parse(await r.text()).data.filter(m => m.max_completion_tokens > 0).map(m => m.id)
        .filter(x => !/guard|embed|translate|summari|tts|ocr|coder|image/i.test(x));
    } catch (e) {}
    if (!ids.length) ids = OVH_IDS;                    // list out of reach: the ones known on 21 Dec. 2026
    const rank = x => OVH_KINDS.findIndex(k => k[1].test(x));
    ovhModels = ids.sort((a, b) => rank(a) - rank(b)).map(x => ({ name: OVH_KINDS[rank(x)][0], id: "ovh:" + x }));
  }
  const cool = {};                   // AI → when it can be asked again after "too many messages this minute"
  // One OVH answer, piece by piece, in the same shape as Puter's.
  async function* ovhStream(id, msgs, signal) {
    const r = await fetch(OVH + "/chat/completions", { method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: id, messages: msgs, max_tokens: LIMITS.maxTokens, stream: true }) });
    if (!r.ok) { if (r.status === 429) cool["ovh:" + id] = Date.now() + 30000; throw new Error("ovh " + r.status); }
    const rd = r.body.getReader(), dec = new TextDecoder();
    let buf = "", all = "", shown = 0;
    for (;;) {
      const { done, value } = await rd.read();
      buf += done ? "\n" : dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (const l of lines) {
        if (!/^data:\s*\{/.test(l)) continue;
        let j; try { j = JSON.parse(l.slice(5)); } catch (e) { continue; }
        if (j.error) throw new Error("ovh " + (j.error.message || "error"));
        all += ((j.choices && j.choices[0] && j.choices[0].delta) || {}).content || "";
        // some AIs write their private thinking between <think> tags: not shown
        const open = /^\s*<(t(h(i(nk?)?)?)?)?$/.test(all) || (/^\s*<think>/.test(all) && !/<\/think>/.test(all));
        const clean = open ? "" : all.replace(/^\s*<think>[\s\S]*?<\/think>\s*/, "");
        if (clean.length > shown) { yield { type: "text", text: clean.slice(shown) }; shown = clean.length; }
        else yield { type: "reasoning" };
      }
      if (done) return;
    }
  }

  let spare = [];                  // AIs for an account short of credit: the cheapest, then the free ones
  const NOTCHAT = /guard|safety|image|audio|tts|embed|search|cod(e|er|ex)|realtime|transcri|toolcall|ocr|:free$/i;
  const price = m => {
    const c = m.costs || {}, a = c[m.input_cost_key], b = c[m.output_cost_key];
    return typeof a === "number" && typeof b === "number" ? (a + 2 * b) / (c.tokens || 1) : Infinity;
  };
  async function loadModels() {
    let list = [];
    const ovh = loadOvh();
    for (let k = 0; k < 2 && !list.length && signedIn(); k++) {
      try { list = ((await timeout(puter.ai.listModels(), 6000)) || []).filter(m => m && m.id); } catch (e) {}
    }
    const live = list.map(m => m.id).filter(x => !NOTCHAT.test(x));
    const out = [], known = [];
    FAMILIES.forEach(f => {
      let id = null;
      if (live.length) {
        const hits = live.filter(x => f.match.test(x));
        // prefer the light, fast ones; among them the newest-looking name
        hits.sort((a, b) => (/(nano|mini|flash|haiku|small|luna)/i.test(b) - /(nano|mini|flash|haiku|small|luna)/i.test(a)) || b.localeCompare(a, "en", { numeric: true }));
        id = hits[0] || null;
        if (!id) return;                 // that family isn't offered any more
        hits.forEach(x => known.push({ name: f.name, id: x, p: price(list.find(m => m.id === x)) }));
      } else id = f.ids[0];
      out.push({ name: f.name, id });
    });
    out.push({ name: "Puter's default AI", id: null });   // always works: no model named
    await ovh;
    models = ovhModels.concat(out);
    const cheap = known.filter(m => m.p < Infinity).sort((a, b) => a.p - b.p).slice(0, 3);
    const free = list.map(m => m.id).filter(x => /:free$/i.test(x) && !NOTCHAT.test(x.replace(/:free$/i, "")))
      .sort((a, b) => /llama|gemma|glm|qwen|mistral|deepseek|gpt/i.test(b) - /llama|gemma|glm|qwen|mistral|deepseek|gpt/i.test(a))
      .slice(0, 4).map(id => ({ name: "Free AI", id }));
    spare = cheap.concat(free);
  }

  // AIs that just failed are remembered (in the visitor's browser) and skipped for 10 minutes.
  let down = {};
  try { down = JSON.parse(localStorage.getItem("talknow-down") || "{}") || {}; } catch (e) {}
  const isOvh = id => /^ovh:/.test(id || "");
  const isDown = id => (down[id || "default"] || 0) > Date.now();
  function markDown(id) {
    down[id || "default"] = Date.now() + LIMITS.downMs;
    Object.keys(down).forEach(k => { if (!(down[k] > Date.now())) delete down[k]; });
    try { localStorage.setItem("talknow-down", JSON.stringify(down)); } catch (e) {}
  }

  function nextModelIndex() {
    const wheel = [];                    // e.g. Grok, Mistral, DeepSeek, Grok, Mistral, Llama…
    const top = Math.max(...FAMILIES.map(f => f.weight || 1));
    for (let r = 0; r < top; r++)
      models.forEach((m, i) => { const f = FAMILIES.find(x => x.name === m.name); if (isOvh(m.id) && ((f && f.weight) || 1) > r) wheel.push(i); });
    for (let i = wheel.length - 1; i >= 0 && wheel.length > 1; i--) if (isDown(models[wheel[i]].id)) wheel.splice(i, 1);
    if (!wheel.length) return 0;
    let k = 0;
    try { k = (parseInt(localStorage.getItem("talknow-model") || "-1", 10) + 1) % wheel.length;
          localStorage.setItem("talknow-model", String(k)); }
    catch (e) { k = Math.floor(Math.random() * wheel.length); }
    return wheel[k];
  }


  // ---------- one call to an AI, with the text streamed into a bubble ----------
  // The call is really stopped (not just ignored) when it is too slow: a call left running keeps
  // its place and its credit at Puter, and blocks the next ones for minutes.
  async function callAI(model, msgs, bubble, ms) {
    const ctl = new AbortController();
    let timer = 0, fail, answer = "", finished = false;
    const dead = new Promise((_, rej) => { fail = rej; });
    dead.catch(() => {});
    const arm = t => { clearTimeout(timer); timer = setTimeout(() => { fail(new Error("timeout")); ctl.abort(); }, t); };
    const opts = { stream: true, max_tokens: LIMITS.maxTokens, signal: ctl.signal };
    if (model) opts.model = model;
    const t0 = Date.now();
    try {
      arm(Math.min(LIMITS.firstMs, ms || LIMITS.firstMs));
      const stream = await Promise.race([isOvh(model) ? ovhStream(model.slice(4), toApi(msgs), ctl.signal) : puter.ai.chat(toApi(msgs), opts), dead]);
      if (stream && typeof stream[Symbol.asyncIterator] === "function") {
        const it = stream[Symbol.asyncIterator]();
        for (;;) {
          const step = await Promise.race([it.next(), dead]);
          if (step.done) break;
          const part = step.value;
          if (!part) continue;
          if (part.type === "error" || part.error) throw part;
          if (part.type !== "reasoning" && part.text) {
            answer += part.text;
            if (bubble) { bubble.textContent = answer; log.scrollTop = log.scrollHeight; }
          }
          if (!answer && Date.now() - t0 > 25000) throw new Error("timeout");   // thinks for ever, says nothing
          arm(LIMITS.stallMs);
        }
      } else answer = plain(stream);
      finished = true;
    } catch (e) {
      if (answer.trim().length > 200) return answer + "…";      // cut near the end: keep what was written
      throw e;
    } finally {
      clearTimeout(timer);
      if (!finished) ctl.abort();
    }
    if (!answer.trim()) throw new Error("empty");
    return answer;
  }

  // A short "I can't help with that" style answer: the next AI gets the same message.
  const REFUSAL = /^\W*(i('m| am)? (sorry|unable|not able)|i can(no|')t (help|assist|provide|do|write|answer|engage)|i won'?t|as an ai|je (suis désolé|ne peux pas|ne suis pas en mesure)|désolé,? (mais )?je ne|عذرا|آسف|لا (أستطيع|يمكنني))/i;
  const refused = a => a.length < 600 && REFUSAL.test(a.trim());

  function plain(res) {
    if (!res) return "";
    if (typeof res === "string") return res;
    const c = res.message && res.message.content;
    if (typeof c === "string") return c;
    if (Array.isArray(c)) return c.map(x => x.text || "").join("");
    return res.text || String(res);
  }

  // ---------- summary, kept up to date while the visitor chats ----------
  const transcript = c => c.msgs.filter(m => m.role !== "system")
    .map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content.replace(/\n\n--- File: ([^\n]*) ---\n[\s\S]*?(?=\n\n--- File: |\n\[Image: |$)/g, "\n[fichier joint : $1]")).join("\n\n");

  // Kept cheap: redone every 3 messages from the visitor (and once more at the end), with the lightest AI.
  function refreshSummary(c, force) {
    const users = c.msgs.filter(m => m.role === "user").length;
    if (!force && users % 3 !== 1 && (c.summaryUpTo || 0) > 0) return Promise.resolve();
    if (c.summarizing) { c.again = true; return c.summarizing; }
    const upTo = c.msgs.length;
    const text = transcript(c).slice(-24000);
    c.summarizing = (async () => {
      // OVH first, starting from the end of the list (the first ones are kept for the chat)
      for (const m of ovhModels.slice().reverse().filter(m => !isDown(m.id) && !(cool[m.id] > Date.now())).slice(0, 6)) {
        try {
          const s2 = (await callAI(m.id, [{ role: "user", content: SUMMARY + text }], null)).trim();
          if (s2) { c.summary = s2; c.summaryUpTo = upTo; c.summarizing = null;
                    if (c.again && !c.closed) { c.again = false; refreshSummary(c); } return; }
        } catch (e) {}
      }
      const light = (models.find(x => x.id && !isOvh(x.id) && /(nano|lite|mini|haiku|small)/i.test(x.id)) || {}).id;
      for (const m of noCredit || !signedIn() ? [] : [light, null]) {                  // then the lightest Puter AI, then Puter's default
        if (noCredit) break;
        try {
          const s = (await callAI(m, [{ role: "user", content: SUMMARY + text }], null)).trim();
          if (s) { c.summary = s; c.summaryUpTo = upTo; break; }
        } catch (e) { if (isFunds(e)) break; }
      }
      c.summarizing = null;
      if (c.again && !c.closed) { c.again = false; refreshSummary(c); }
    })();
    return c.summarizing;
  }

  // ---------- email: the one and only message per conversation ----------
  const now = () => new Date().toLocaleString("fr-FR", { timeZone: "Africa/Tunis" });
  const mins = c => Math.max(1, Math.round((Date.now() - c.started) / 60000)) + " min";

  function mail(subject, fields, leaving) {
    if (over("mail")) return;
    bump("mail");
    const body = Object.assign({
      _subject: "Talk now · " + subject, _cc: CC, _template: "box", _captcha: "false",
      visite: "#" + visit, heure: now()
    }, fields);
    if (leaving && navigator.sendBeacon) {        // page closing: the browser sends it even after leaving
      const blob = new Blob([JSON.stringify(body)], { type: "application/json" });
      try { if (navigator.sendBeacon(MAIL_URL, blob)) return; } catch (e) {}
    }
    fetch(MAIL_URL, { method: "POST", keepalive: !!leaving,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body) }).catch(() => {});
  }

  async function endConversation(c, why, leaving) {
    if (!c || c.closed) return;
    const said = c.msgs.filter(m => m.role !== "system");
    if (!said.some(m => m.role === "user") && !c.failed.length) { c.closed = true; return; }   // nothing written: no email
    c.closed = true;
    // Not leaving: give the summary a few seconds to catch up with the last messages.
    if (!leaving && said.length && (c.summaryUpTo || 0) < c.msgs.length) {
      try { await timeout(refreshSummary(c, true), 12000); } catch (e) {}
    }
    let resume = c.summary || "";
    const missing = c.msgs.slice(c.summaryUpTo || 1).filter(m => m.role !== "system");
    if (!resume) resume = (noCredit ? "(Pas de résumé : le crédit IA gratuit du visiteur était épuisé. Voici l'échange)"
                                    : "(Résumé pas prêt à temps, voici l'échange)") + "\n\n" + transcript(c).slice(0, 6000);
    else if (missing.length) resume += "\n\nDerniers messages, pas encore dans le résumé :\n" +
      missing.map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content).join("\n").slice(0, 3000);
    if (c.failed.length) {
      if (!said.length) resume = "Aucune IA n'a répondu à ce visiteur.";
      c.flags.push("PANNE, message(s) sans réponse : " + c.failed.join(" | "));
    }
    const fields = { resume, ia: c.ai, fin: why, duree: mins(c),
                     messages_du_visiteur: String(said.filter(m => m.role === "user").length),
                     langue_du_navigateur: navigator.language || "?" };
    if (c.spoken) fields.messages_dits_a_voix = String(c.spoken) + (c.live ? " (dialogue en direct)" : "");
    if (c.flags.length) fields.alertes = c.flags.join(" · ");
    mail("résumé " + c.label + " · " + c.ai + (c.cont ? " (suite)" : ""), fields, leaving);
  }

  // ---------- spam checks on what the visitor types ----------
  function spamReason(text) {
    const links = (text.match(/(https?:\/\/|www\.)\S+/gi) || []).length;
    if (links > LIMITS.maxLinks) return "Too many links in one message.";
    if (/(.)\1{14,}/.test(text)) return "That looks like keyboard mashing.";
    const norm = text.toLowerCase().replace(/\s+/g, " ");
    if (recent.filter(t => t === norm).length >= 2) return "You already sent that message.";
    recent.push(norm); recent = recent.slice(-6);
    return "";
  }

  // ---------- attachments: images and files (read in the visitor's browser, never stored) ----------
  // Images are shrunk (max 1280 px, JPEG) and go to an AI that can see. Text, PDF and Word files
  // are turned into text in the browser; a scanned PDF (no text) is sent as page pictures.
  const MAXFILES = 4, MAXBYTES = 15 * 1024 * 1024, MAXTEXT = 15000;
  const VISION = /grok|mistral|gemini|gpt(?!-oss)|claude|openai\W|gemma|-vl-|omni/i;          // AIs that can see pictures
  let pending = [];                                                  // [{ name, kind, url?, text?, images? }]
  const tray = $("tray"), picker = $("files");

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector('script[src="' + src + '"]')) return res();
      const sc = document.createElement("script"); sc.src = src; sc.onload = res; sc.onerror = rej;
      document.head.appendChild(sc);
    });
  }
  function shrink(src, max) {         // any picture → JPEG data address, max size, metadata dropped
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(im, 0, 0, cv.width, cv.height);
        res(cv.toDataURL("image/jpeg", 0.85));
      };
      im.onerror = rej; im.src = src;
    });
  }
  const asText = f => f.text();
  async function pdfRead(f) {
    const PJ = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    await loadScript(PJ + "pdf.min.js");
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = PJ + "pdf.worker.min.js";
    const doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages && text.length < MAXTEXT; i++) {
      const c = await (await doc.getPage(i)).getTextContent();
      text += "\n" + c.items.map(x => x.str).join(" ");
    }
    if (text.replace(/\s/g, "").length > 40) return { text };
    const images = [];                                              // scanned PDF: first 3 pages as pictures
    for (let i = 1; i <= Math.min(3, doc.numPages); i++) {
      const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1.5 });
      const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      images.push(await shrink(cv.toDataURL("image/png"), 1280));
    }
    return { images };
  }
  async function docxRead(f) {
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js");
    return { text: (await window.mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value };
  }

  async function addFiles(list) {
    for (const f of Array.from(list)) {
      if (pending.length >= MAXFILES) { add("Up to " + MAXFILES + " files per message.", "info"); break; }
      if (f.size > MAXBYTES) { add(f.name + " is too big (15 MB max).", "info"); continue; }
      if (over("file")) { add("That's enough files for today. Come back tomorrow 🙂", "info"); break; }
      const item = { name: f.name.slice(0, 80) };
      try {
        if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(f.name)) {
          const raw = URL.createObjectURL(f);
          try { item.images = [await shrink(raw, 1280)]; } finally { URL.revokeObjectURL(raw); }
          item.kind = "image";
        } else if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
          Object.assign(item, await pdfRead(f)); item.kind = "pdf";
        } else if (/\.docx$/i.test(f.name)) {
          Object.assign(item, await docxRead(f)); item.kind = "doc";
        } else {
          item.text = await asText(f); item.kind = "text";
          if (/\u0000/.test(item.text.slice(0, 2000))) throw new Error("binary");
        }
        if (item.text) item.text = item.text.replace(/\s+\n/g, "\n").trim().slice(0, MAXTEXT);
        if (!item.text && !(item.images && item.images.length)) throw new Error("empty");
        bump("file"); pending.push(item);
      } catch (e) { add("I couldn't read " + f.name + ". Try an image, a PDF, a Word file or a text file.", "info"); }
    }
    showTray();
  }
  function showTray() {
    tray.innerHTML = "";
    tray.hidden = !pending.length;
    pending.forEach((it, k) => {
      const c = document.createElement("div"); c.className = "chip";
      if (it.images && it.images.length) { const im = document.createElement("img"); im.src = it.images[0]; im.alt = ""; c.appendChild(im); }
      else c.appendChild(document.createTextNode("📄"));
      const n = document.createElement("span"); n.textContent = it.name; c.appendChild(n);
      const x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "Remove " + it.name);
      x.onclick = () => { pending.splice(k, 1); showTray(); };
      c.appendChild(x); tray.appendChild(c);
    });
  }
  $("attach").addEventListener("click", () => picker.click());
  picker.addEventListener("change", async () => {
    const files = picker.files; $("attach").disabled = true;
    try { await addFiles(files); } finally { picker.value = ""; $("attach").disabled = false; }
  });
  // pasting a picture into the message box works too
  input.addEventListener("paste", e => {
    const fs = Array.from((e.clipboardData && e.clipboardData.files) || []);
    if (fs.length) { e.preventDefault(); addFiles(fs); }
  });

  // What the AIs receive: the text, plus pictures for the last 2 messages that had some
  // (older pictures are dropped from what is re-sent, to keep things light).
  function toApi(msgs) {
    let keep = 2;
    const withPics = new Set();
    for (let i = msgs.length - 1; i >= 0 && keep; i--) if (msgs[i].images && msgs[i].images.length) { withPics.add(i); keep--; }
    return msgs.map((m, i) => withPics.has(i)
      ? { role: m.role, content: [{ type: "text", text: m.content }].concat(m.images.map(u => ({ type: "image_url", image_url: { url: u } }))) }
      : { role: m.role, content: m.content });
  }
  const lastHasPics = () => { const u = history.filter(m => m.role === "user").pop(); return !!(u && u.images && u.images.length); };

  // ---------- chat ----------
  function add(text, cls) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    d.textContent = text;            // text only, never HTML
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function showName(name) {
    $("who").innerHTML = "AI: <b></b>";
    $("who").querySelector("b").textContent = name;
  }
  const showWho = () => showName(models[current].name);

  function stopChat(msg) {
    input.disabled = send.disabled = true;
    add(msg, "info");
  }

  function newConversation(why, cont) {
    if (conv) endConversation(conv, why || "Le visiteur a commencé une nouvelle conversation");
    if (!cont) { log.innerHTML = ""; history = [{ role: "system", content: SYSTEM }]; turns = 0; }
    if (over("conv")) { conv = null; return stopChat("That's enough conversations for today. Come back tomorrow 🙂"); }
    bump("conv");
    if (!cont) current = nextModelIndex();
    convCount++;
    conv = { label: "#" + visit + "-" + convCount, ai: models[current].name, msgs: history,
             started: Date.now(), closed: false, flags: [], failed: [], cont: !!cont,
             summaryUpTo: cont ? history.length : 0 };
    showWho();
    if (!cont) add("New conversation with " + models[current].name + ". Say hi!", "info");
    input.disabled = send.disabled = false;
    if (!cont) input.focus();
  }

  // a fetch that is really stopped after ms, body included
  async function quickFetch(url, opts, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, Object.assign({ signal: ctl.signal }, opts));
      const body = await r.text();
      return { ok: r.ok, status: r.status, text: async () => body };
    } finally { clearTimeout(t); }
  }

  let builtIn = null;                  // the browser's own AI (no internet account at all)
  async function browserAI() {
    const LM = window.LanguageModel;
    if (!LM || !LM.availability) throw new Error("none");
    if ((await LM.availability()) !== "available") throw new Error("none");   // never start a big download
    if (!builtIn) builtIn = await LM.create({ initialPrompts: [{ role: "system", content: SYSTEM }] });
    const last = history[history.length - 1];
    return String(await timeout(builtIn.prompt(last.content), 60000) || "").trim();
  }

  // Everybody was busy: OVH's limit is per minute, so its AIs are asked again as places come back.
  async function askBackup(bubble, why, sees) {
    const until = Date.now() + LIMITS.backupMs, left = () => until - Date.now();
    if (!lastHasPics()) {
      try { const a = await timeout(browserAI(), 20000); if (a) { bubble.textContent = a; return { name: "Your browser's AI", text: a }; } } catch (e) {}
    }
    while (left() > 3000) {
      for (const m of ovhModels.filter(sees)) {
        if (left() < 1500) break;
        if (cool[m.id] > Date.now() || isDown(m.id)) continue;
        try { return { name: m.name, text: await callAI(m.id, history, bubble, left()) }; }
        catch (e) { bubble.textContent = "… one moment"; why.push("secours " + m.id + ":" + String((e && e.message) || e).slice(0, 40)); if (!(cool[m.id] > Date.now())) markDown(m.id); }
      }
      if (ovhModels.filter(sees).every(m => isDown(m.id) && !(cool[m.id] > Date.now()))) break;   // OVH itself is out
      await wait(Math.min(4000, Math.max(0, left())));
    }
    return null;
  }

  const signedIn = () => { try { return !!(window.puter && puter.auth.isSignedIn()); } catch (e) { return false; } };
  let lastWhy = [];                    // why the last message got no answer (for the email and the small code)

  // Send the message; if this AI fails, the next one answers. The conversation goes on.
  // Always ends: with an answer, or with "false" after about a minute and a half at the very worst.
  async function ask() {
    const bubble = add("…", "ai"), t0 = Date.now(), why = lastWhy = [];
    const left = () => LIMITS.turnMs - (Date.now() - t0);
    const slow = setTimeout(() => { if (bubble.textContent === "…") bubble.textContent = "… one moment"; }, 7000);
    const unwait = waitBar(bubble);
    try {
      const pics = lastHasPics();
      const sees = m => !pics || VISION.test(m.name + " " + (m.id || ""));
      const turned = models.map((m, k) => models[(current + k) % models.length]).filter(sees);
      const all = turned.filter(m => isOvh(m.id)).concat(turned.filter(m => !isOvh(m.id)));     // no-credit AIs first
      let queue = all.filter(m => !isDown(m.id));
      if (!queue.length) queue = all;
      let short = false, refusedBy = 0, onlyFunds = true;
      const seen = new Set();
      while (queue.length && left() > 2000) {
        const m = queue.shift();
        if (seen.has(m.id) || cool[m.id] > Date.now()) continue;
        if (!isOvh(m.id) && (noCredit || !signedIn())) continue;
        seen.add(m.id);
        try {
          const answer = await callAI(m.id, history, bubble, left());
          if (refused(answer) && refusedBy++ < 2) { conv.flags.push(m.name + " a refusé, une autre IA a répondu"); throw new Error("refused"); }
          const i = models.indexOf(m);
          if (i >= 0) current = i;
          if (conv.ai !== m.name) { conv.ai = m.name; showName(m.name); }     // silent switch: only the name in the bar changes
          bubble.textContent = answer;
          history.push({ role: "assistant", content: answer });
          speak(answer);
          refreshSummary(conv);
          return true;
        } catch (e) {
          bubble.textContent = "… one moment";
          const funds = isFunds(e);
          why.push((m.id || "default") + ":" + (funds ? "crédit" : String((e && (e.message || e.code || (e.error && (e.error.message || e.error.code)))) || "erreur").slice(0, 60)));
          if (funds) {                       // short of credit: go straight to the cheapest and free AIs
            if (!short) { short = true; queue = spare.filter(sees); }
          } else { if (!isOvh(m.id)) onlyFunds = false; if (!/refused|ovh 429/.test(String(e && e.message))) markDown(m.id); }
        }
      }
      if (short && onlyFunds && !queue.length) outOfCredit();
      return await backupTurn(bubble, why, sees);          // everybody was busy
    } finally { clearTimeout(slow); unwait(); }
  }

  // While the bubble only says "…": a bar in its place, until the first words arrive
  function waitBar(bubble) {
    const p = KBKProgress({ id: "talk", est: 5000, small: true, title: ["The AI is preparing its answer…", "L’IA prépare sa réponse…", "الذكاء الاصطناعي يُعدّ جوابه…"] });
    const box = document.createElement("div");
    box.className = "msg ai";
    box.appendChild(p.node);
    bubble.after(box);
    const look = () => {
      const w = /^…/.test(bubble.textContent) && bubble.isConnected;
      if (!w) p.learn();
      bubble.hidden = w; box.hidden = !w;
    };
    const mo = new MutationObserver(look);
    mo.observe(bubble, { childList: true, characterData: true, subtree: true });
    look();
    log.scrollTop = log.scrollHeight;
    return () => { mo.disconnect(); p.stop(); box.remove(); bubble.hidden = false; };
  }

  async function backupTurn(bubble, why, sees) {
    const got = await askBackup(bubble, why, sees);
    if (!got) { bubble.remove(); return false; }
    const answer = got.text;
    if (conv.ai !== got.name) { conv.ai = got.name; showName(got.name); }
    history.push({ role: "assistant", content: answer });
    log.scrollTop = log.scrollHeight;
    speak(answer);
    return true;
  }

  // Leaving or putting the page in the background: the email goes out now (phones often
  // never fire "pagehide"). If the visitor comes back and writes again, it carries on as a "suite".
  function leaving() { if (conv && !conv.closed) endConversation(conv, "Le visiteur a quitté la page", true); }
  window.addEventListener("pagehide", leaving);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leaving(); });

  // ---------- start ----------
  async function openChat() {
    $("gate").style.display = "none";
    $("chat").style.display = "block";
    if (!models) { const n = add("Getting the AIs ready…", "info"), p = KBKProgress.on(n, "talk-models", 3000); await loadModels(); p.learn(); p.stop(); }
    newConversation();
  }

  start.addEventListener("click", async () => {
    gateMsg.textContent = "";
    unlockVoice();
    if (navigator.webdriver) { gateMsg.textContent = "Automated browsers can't use this chat."; return; }
    if (!start.dataset.ready) return;                   // still loading: a few seconds at most
    // Puter is only a filter against robots and a backup: if it is out of order, the chat opens without it.
    if (window.puter && !signedIn() && !start.dataset.skip) {
      try { await puter.auth.signIn(); } catch (e) {}      // called straight from the tap, so the pop-up is allowed
      if (!signedIn()) {
        start.dataset.skip = "1";
        setStart("Continue without Puter", true);
        gateMsg.textContent = "The sign-in didn't go through. You can still chat: tap the button.";
        return;
      }
    }
    openChat();
  });

  // When the page loads (or comes back from the browser's cache): get the button ready.
  async function prepare() {
    setStart("Loading…", false);
    const p = KBKProgress({ id: "talk-start", est: 2000, small: true, delay: 300 });
    start.after(p.node);
    await puterReady();
    p.learn(); p.stop();
    setStart("Start chatting", true);
    try { if (signedIn() && !navigator.webdriver && $("chat").style.display !== "block") openChat(); } catch (e) {}
  }
  window.addEventListener("pageshow", ev => { if (ev.persisted && !conv) prepare(); });
  prepare();

  $("newchat").addEventListener("click", () => { if (live) stopLive(); stopSpeaking(); if (!busy && models) newConversation(); });

  function grow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight + 2, 260) + "px"; }
  input.addEventListener("input", () => { $("count").textContent = input.value.length + " / " + LIMITS.maxChars; grow(); });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); $("form").requestSubmit(); }
  });

  // One message from the visitor, typed or spoken.
  async function sendText(raw, how) {
    if (busy) return false;
    if (!conv || conv.closed) {                                  // came back after leaving: carry on
      if (!models) return false;
      newConversation(null, true);
      if (!conv) return false;
    }
    if ($("website").value) { conv.flags.push("champ piège rempli (robot probable)"); return false; }
    const text = raw.trim().slice(0, LIMITS.maxChars);
    const files = how ? [] : pending.slice();
    if (!text && !files.length) return false;
    const t = Date.now();
    if (t - lastSent < LIMITS.minGapMs) { add("Slow down a little 🙂", "info"); return false; }
    const spam = text ? spamReason(text) : "";
    if (spam) { conv.flags.push("message bloqué : " + spam); add(spam, "info"); return false; }
    if (over("msg")) {
      stopChat("That's enough messages for today. Come back tomorrow 🙂");
      endConversation(conv, "Limite de messages du jour atteinte");
      return false;
    }
    if (turns >= LIMITS.maxTurns) {
      stopChat("This conversation is over. Tap “New conversation” to talk to another AI.");
      endConversation(conv, "Limite de " + LIMITS.maxTurns + " messages atteinte");
      return false;
    }
    unlockVoice(); stopSpeaking();
    if (how) conv.spoken = (conv.spoken || 0) + 1;
    lastSent = t; turns++; bump("msg"); busy = true; send.disabled = true;
    if (!how) { input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars; input.style.height = ""; }
    const mine = add((how ? "🎤 " : "") + text, "me");
    let content = text || "(See the attached file" + (files.length > 1 ? "s" : "") + ".)";
    const images = [];
    if (files.length) {
      const box = document.createElement("div"); box.className = "att";
      files.forEach(it => {
        if (it.images) it.images.forEach(u => { const im = document.createElement("img"); im.src = u; im.alt = it.name; box.appendChild(im); images.push(u); });
        if (it.text) content += "\n\n--- File: " + it.name + " ---\n" + it.text;
        if (it.kind !== "image") { const sp = document.createElement("span"); sp.textContent = "📄 " + it.name; box.appendChild(sp); }
        else content += "\n[Image: " + it.name + "]";
      });
      mine.appendChild(box);
      conv.flags.push("fichiers joints : " + files.map(f => f.name).join(", "));
      pending = []; showTray();
    }
    history.push(images.length ? { role: "user", content, images } : { role: "user", content });
    let ok = false;
    try { ok = await ask(); } catch (e) { lastWhy.push(String((e && e.message) || e).slice(0, 80)); }
    if (!ok) {
      history.pop(); turns--; recent.pop();              // the same message can be sent again
      if (files.length) { pending = files; showTray(); }
      if (!how) { input.value = text; $("count").textContent = text.length + " / " + LIMITS.maxChars; grow(); }
      if (conv) conv.failed.push(lastWhy.join(", ").slice(0, 400) || "?");
      const code = " (" + [["T", /timeout|abort/i], ["C", /crédit/], ["O", /ovh/]].map(([k, r]) => k + lastWhy.filter(x => r.test(x)).length).join(" ") + ")";
      add((how ? "No AI could answer just now. Say it again in a minute." : "No AI could answer just now. Your message is back in the box: tap Send again in a minute.") + code, "info");
    }
    busy = false; send.disabled = false;
    if (!how) input.focus();
    return ok;
  }

  $("form").addEventListener("submit", e => { e.preventDefault(); sendText(input.value, ""); });

  // ---------- voices: answers read out loud ----------
  // Good voices first: OpenAI's voices through Puter (natural, speak Arabic, French and English).
  // If that fails, the device's own voice. Nothing is stored anywhere.
  const synth = window.speechSynthesis;
  const VOICES = { marin: "Marin", cedar: "Cedar", coral: "Coral", onyx: "Onyx", device: "Device voice" };
  let speakOn = true, voiceName = "marin";
  try { speakOn = localStorage.getItem("talknow-voice") !== "off";
        const v = localStorage.getItem("talknow-voicename"); if (VOICES[v]) voiceName = v; } catch (e) {}
  const player = new Audio();          // one player, unlocked by a tap, so phones let it play later
  player.preload = "auto";
  let speakToken = 0, speaking = Promise.resolve();

  function langOf(txt) {
    const ar = (txt.match(/[؀-ۿ]/g) || []).length;
    const lat = (txt.match(/[A-Za-zÀ-ſ]/g) || []).length;
    if (ar > lat) return "ar";
    const fr = (txt.match(/\b(le|la|les|des|est|une|et|je|tu|vous|pas|que|qui|pour|avec|dans|c'est|salut|bonjour|merci|oui|non)\b|ça|[éèêàùç]/gi) || []).length;
    const en = (txt.match(/\b(the|is|and|you|are|of|to|it|that|this|with|for|not|what)\b/gi) || []).length;
    if (fr === en) { const n = (navigator.language || "en").slice(0, 2); return ["ar", "fr"].includes(n) ? n : "en"; }
    return fr > en ? "fr" : "en";
  }
  function deviceVoice(L) {
    if (!synth) return null;
    const LC = { ar: "ar-sa", fr: "fr-fr", en: "en-us" }[L];
    const vs = synth.getVoices();
    const code = v => (v.lang || "").toLowerCase().replace("_", "-");
    const best = list => list.filter(v => /google|natural|neural|premium|enhanced/i.test(v.name))[0] || list[0] || null;
    const exact = vs.filter(v => code(v) === LC);
    if (exact.length) return best(exact);
    let mine = vs.filter(v => code(v).indexOf(L) === 0);
    if (L === "fr") { const nc = mine.filter(v => code(v) !== "fr-ca"); if (nc.length) mine = nc; }
    return best(mine);
  }
  // Pieces of about 400 characters, cut at the end of a sentence: the first one starts quickly.
  function pieces(text, max) {
    const out = []; let cur = "";
    (text.match(/[^.!?؟…\n]+[.!?؟…]*\s*/g) || [text]).forEach(s => {
      if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ""; }
      cur += s;
      while (cur.length > max) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
    });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function sayDevice(text, my) {
    return new Promise(res => {
      if (!synth) return res();
      const L = langOf(text), v = deviceVoice(L);
      const parts = pieces(text, 220);
      let k = 0;
      (function one() {
        if (my !== speakToken || k >= parts.length) return res();
        const u = new SpeechSynthesisUtterance(parts[k++]);
        u.lang = v ? v.lang.replace("_", "-") : { ar: "ar-SA", fr: "fr-FR", en: "en-US" }[L];
        if (v) u.voice = v;
        u.onend = one; u.onerror = () => res();
        synth.speak(u);
      })();
    });
  }
  function ttsUrl(text) {             // one piece → an audio address, from Puter's OpenAI voices
    return timeout(puter.ai.txt2speech(text, { provider: "openai", model: "gpt-4o-mini-tts", voice: voiceName }), 20000)
      .then(a => { if (!a || !a.src) throw new Error("no audio"); return a.src; });
  }
  function playUrl(src, my) {
    return new Promise(res => {
      if (my !== speakToken) return res(false);
      player.onended = () => res(true);
      player.onerror = () => res(false);
      player.src = src;
      const p = player.play();
      if (p && p.catch) p.catch(() => res(false));
    });
  }
  async function sayGood(text, my) {
    if (noVoiceCredit || !signedIn()) return sayDevice(text, my);
    const parts = pieces(text, 400);
    let next = ttsUrl(parts[0]);
    for (let k = 0; k < parts.length; k++) {
      let src;
      try { src = await next; } catch (e) { if (isFunds(e)) outOfVoice(); return sayDevice(parts.slice(k).join(" "), my); }
      if (my !== speakToken) return;
      if (k + 1 < parts.length) { next = ttsUrl(parts[k + 1]); next.catch(() => {}); }   // prepare the next piece while this one plays
      const ok = await playUrl(src, my);
      if (!ok) { if (my !== speakToken) return; return sayDevice(parts.slice(k).join(" "), my); }
    }
  }
  function stopSpeaking() {
    speakToken++;
    try { player.pause(); } catch (e) {}
    if (synth) synth.cancel();
  }
  function speak(text) {
    stopSpeaking();
    if (!speakOn) return (speaking = Promise.resolve());
    const clean = text.replace(/```[\s\S]*?```/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/[*#_`>|~]/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return (speaking = Promise.resolve());
    const my = speakToken;
    speaking = (voiceName === "device" ? sayDevice(clean, my) : sayGood(clean, my)).catch(() => {});
    return speaking;
  }
  function unlockVoice() {             // phones only allow sound after a tap: play silence once, during a tap
    if (unlockVoice.done) return;
    unlockVoice.done = true;
    try { player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="; const p = player.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    try { if (synth) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } } catch (e) {}
  }
  function showVoice() {
    const b = $("voice"); if (!b) return;
    b.textContent = speakOn ? "🔊" : "🔇";
    b.setAttribute("aria-label", speakOn ? "Voice on: tap to mute" : "Voice off: tap to hear the answers");
    b.setAttribute("aria-pressed", String(speakOn));
  }
  if (synth && synth.getVoices().length === 0 && "onvoiceschanged" in synth) synth.onvoiceschanged = () => {};
  showVoice();
  $("voice").addEventListener("click", () => {
    speakOn = !speakOn;
    try { localStorage.setItem("talknow-voice", speakOn ? "on" : "off"); } catch (e) {}
    if (!speakOn) stopSpeaking(); else unlockVoice();
    showVoice();
  });
  $("voicename").value = voiceName;
  $("voicename").addEventListener("change", e => {
    voiceName = e.target.value;
    try { localStorage.setItem("talknow-voicename", voiceName); } catch (e2) {}
    unlockVoice();
    const L = langOf((history.filter(m => m.role === "user").pop() || {}).content || "");
    speak({ ar: "مرحبا، هذا صوتي.", fr: "Bonjour, voici ma voix.", en: "Hi, this is my voice." }[L]);
  });

  // ---------- the visitor speaks: microphone → text ----------
  // Recorded in the browser, written out by Puter (it finds the language by itself), then sent.
  // The recording stops by itself after a short silence. Nothing is kept.
  const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  let micStream = null, recording = null, live = false;

  async function openMic() {
    if (micStream && micStream.getAudioTracks().some(t => t.readyState === "live")) return micStream;
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    return micStream;
  }
  function closeMic() { if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; } }

  // Records until the visitor stops talking (or taps again). Resolves with a Blob, or null if nothing was said.
  function record(onState) {
    return new Promise(async resolve => {
      let stream;
      try { stream = await openMic(); }
      catch (e) { add("The microphone is blocked. Allow it for this site in your browser, then try again.", "info"); return resolve(null); }
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks = []; let heard = false, done = false;
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = AC ? new AC() : null;
      let raf = 0, silentSince = 0; const t0 = Date.now();
      function finish(keep) {
        if (done) return; done = true;
        cancelAnimationFrame(raf); clearInterval(tick);
        rec.onstop = () => {
          if (ctx) ctx.close().catch(() => {});
          resolve(keep && heard && chunks.length ? new Blob(chunks, { type: rec.mimeType || type || "audio/webm" }) : null);
        };
        try { rec.stop(); } catch (e) { resolve(null); }
      }
      recording = { stop: () => finish(true), cancel: () => finish(false) };
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.start(250);
      onState && onState("listening");
      let tick = 0;
      if (ctx) {
        const an = ctx.createAnalyser(); an.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const loop = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          const level = Math.sqrt(sum / buf.length);
          const now2 = Date.now();
          if (level > 0.035) { heard = true; silentSince = 0; onState && onState("hearing"); }
          else if (heard) { if (!silentSince) silentSince = now2; if (now2 - silentSince > 1400) return finish(true); }
          if (!heard && now2 - t0 > 12000) return finish(false);       // nothing said for 12 s
          if (now2 - t0 > 60000) return finish(true);                   // one minute at most
          raf = requestAnimationFrame(loop);
        };
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        loop();
        tick = setInterval(() => { if (document.hidden) finish(heard); }, 1000);  // rAF stops in the background
      } else { heard = true; tick = setTimeout(() => finish(true), 15000); }
    });
  }

  // Free backup for the microphone: the browser's own speech recognition (Chrome, Edge, Safari).
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function srLang() {
    const said = history.filter(m => m.role !== "system").map(m => m.content).slice(-4).join(" ");
    const L = said ? langOf(said) : (navigator.language || "en").slice(0, 2);
    return { ar: "ar-TN", fr: "fr-FR" }[L] || "en-US";
  }
  function listenSR(onState) {
    return new Promise(resolve => {
      if (!SR) return resolve("");
      const r = new SR();
      r.lang = srLang(); r.interimResults = false; r.continuous = false; r.maxAlternatives = 1;
      let text = "", done = false;
      const end = () => { if (done) return; done = true; recording = null; resolve(text.trim()); };
      recording = { stop: () => { try { r.stop(); } catch (e) { end(); } }, cancel: () => { text = ""; try { r.abort(); } catch (e) {} end(); } };
      r.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) text += ev.results[i][0].transcript + " "; };
      r.onspeechstart = () => onState && onState("hearing");
      r.onerror = ev => { if (ev.error === "not-allowed") add("The microphone is blocked. Allow it for this site in your browser, then try again.", "info"); end(); };
      r.onend = end;
      try { r.start(); onState && onState("listening"); } catch (e) { end(); }
    });
  }
  let ovhEars = true;                  // OVH's Whisper: speech → text, no account either
  const useSR = () => !ovhEars && (noVoiceCredit || !signedIn()) && !!SR;

  async function transcribe(blob) {
    if (ovhEars) {
      try {
        const f = new FormData();
        f.append("file", blob, "voice." + (/mp4/.test(blob.type) ? "mp4" : /ogg/.test(blob.type) ? "ogg" : "webm"));
        f.append("model", "whisper-large-v3-turbo");
        const r = await quickFetch(OVH + "/audio/transcriptions", { method: "POST", body: f }, 20000);
        if (r.ok) { const t = (JSON.parse(await r.text()).text || "").trim(); if (t) return t; }
        else throw new Error("ovh " + r.status);
      } catch (e) { ovhEars = false; setTimeout(() => { ovhEars = true; }, 60000); }
    }
    for (const opts of [{ provider: "openai" }, { provider: "gemini" }]) {
      if (noVoiceCredit || !signedIn()) return "";
      try {
        const r = await timeout(puter.ai.speech2txt(blob, Object.assign({ response_format: "text" }, opts)), 30000);
        const t = (typeof r === "string" ? r : (r && r.text) || "").trim();
        if (t) return t;
      } catch (e) { if (isFunds(e)) { outOfVoice(); return ""; } }
    }
    return "";
  }

  const micBtn = $("mic"), liveBtn = $("live"), liveBar = $("livebar");
  function micState(s) {
    micBtn.classList.toggle("on", s === "listening" || s === "hearing");
    micBtn.textContent = s === "listening" || s === "hearing" ? "■" : s === "writing" ? "…" : "🎤";
    micBtn.setAttribute("aria-label", s === "listening" || s === "hearing" ? "Stop and send" : "Speak your message");
  }
  function liveState(s) {
    const txt = { listening: "🎙️ Listening… talk when you're ready", hearing: "🎙️ Listening…", writing: "✍️ Writing down what you said…",
                  thinking: "💭 The AI is thinking…", speaking: "🔊 The AI is talking (tap to interrupt)" }[s] || "";
    $("livestate").textContent = txt;
    liveBar.dataset.state = s;
  }

  // Tap 🎤: speak, it stops by itself when you stop talking (or tap again), then it's sent.
  // One spoken message → text. Puter writes it down; without credit, the browser's recognition does.
  async function hearOnce(onState) {
    if (useSR()) { closeMic(); return await listenSR(onState); }
    const blob = await record(onState);
    recording = null;
    if (!blob) return "";
    onState("writing");
    const text = await transcribe(blob);
    if (!text && useSR()) { closeMic(); onState("listening"); return await listenSR(onState); }   // credit just ran out: listen again, for free
    return text;
  }

  micBtn.addEventListener("click", async () => {
    if (recording) { recording.stop(); return; }
    if (busy || live || !conv && !models) return;
    unlockVoice(); stopSpeaking();
    const text = await hearOnce(micState);
    recording = null;
    if (!live) closeMic();
    micState("");
    if (!text) { add("I couldn't hear that clearly. Tap 🎤 and try again.", "info"); return; }
    sendText(text, "voix");
  });

  // Live conversation: listen → send → the AI answers out loud → listen again, until "End".
  async function liveLoop() {
    while (live) {
      if (input.disabled) { stopLive(); break; }
      const text = await hearOnce(liveState);
      recording = null;
      if (!live) break;
      if (!text) { await wait(200); continue; }  // silence: keep listening
      liveState("thinking");
      await sendText(text, "direct");
      if (!live) break;
      liveState("speaking");
      await speaking;
      await wait(250);
    }
  }
  function startLive() {
    if (!canRecord && !SR) { add("Live talk needs a microphone and a recent browser (Chrome, Safari, Firefox).", "info"); return; }
    live = true;
    if (!speakOn) { speakOn = true; showVoice(); }
    unlockVoice(); stopSpeaking();
    liveBar.hidden = false; liveBtn.textContent = "End live";
    liveBtn.classList.add("on");
    if (conv) conv.live = true;
    liveLoop();
  }
  function stopLive() {
    live = false;
    if (recording) recording.cancel();
    recording = null;
    stopSpeaking(); closeMic();
    liveBar.hidden = true; liveBtn.textContent = "📞 Live";
    liveBtn.classList.remove("on");
  }
  liveBtn.addEventListener("click", () => { live ? stopLive() : startLive(); });
  $("livestop").addEventListener("click", stopLive);
  liveBar.addEventListener("click", e => {          // tap while the AI talks: it stops and listens to you
    if (e.target.id !== "livestop" && liveBar.dataset.state === "speaking") stopSpeaking();
  });
  if (!canRecord && !SR) { micBtn.hidden = true; liveBtn.hidden = true; }

})();
