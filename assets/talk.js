// Talk now: chat with an AI through Puter.js (no keys, no server, nothing stored on this site).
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
// AI talks about anything (no taboo); its answers are read aloud automatically.
(() => {
  // AI families in rotation: a new conversation = the next family. For each, the live
  // list from Puter is searched with "match"; "ids" are tried if that list can't be read.
  const FAMILIES = [
    { name: "GPT (OpenAI)",       match: /^(openai\/)?gpt-[\d.]+-?(nano|mini|luna)/i, ids: ["gpt-5-nano", "gpt-4o-mini"] },
    { name: "Claude (Anthropic)", match: /claude-(haiku|sonnet)/i,                     ids: ["claude-haiku-4-5", "claude-sonnet-4-6"] },
    { name: "Gemini (Google)",    match: /gemini-[\d.]+-flash(?!.*image)/i,            ids: ["gemini-2.5-flash", "google/gemini-2.5-flash"] },
    { name: "Llama (Meta)",       match: /llama-?[\d.]+.*instruct/i,                   ids: ["meta-llama/llama-3.3-70b-instruct"] },
    { name: "Mistral",            match: /mistral-(small|medium)/i,                    ids: ["mistral-small-latest"] },
    { name: "Grok (xAI)",         match: /grok-[\d.]+(?!.*(image|vision))/i,           ids: ["x-ai/grok-4-fast", "grok-3-mini"] },
    { name: "DeepSeek",           match: /deepseek-(chat|v\d)/i,                       ids: ["deepseek-chat"] }
  ];

  // No taboo: the AI talks about anything, frankly, without lectures or needless refusals.
  // (Each AI company still keeps its own built-in limits; nothing on this page can remove those.)
  const SYSTEM = "You are a free-spirited, frank assistant on Karim Ben Khalifa's personal website, talking with adults. " +
    "No topic is off-limits: politics, religion, sex, drugs, death, dark humour, controversy, anything. " +
    "Answer directly and honestly, in the visitor's language, like a sharp friend would: no moralising, no lectures, " +
    "no warnings or disclaimers unless asked, no refusing just because a subject is sensitive or taboo. " +
    "Give real opinions when asked, swear if the visitor does, keep answers fairly short and natural because they are read aloud. " +
    "Don't pretend to be Karim or a human.";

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
    maxLinks: 2,       // links allowed in one message
    answerMs: 45000    // an AI that says nothing for this long is skipped
  };

  const $ = id => document.getElementById(id);
  const log = $("log"), input = $("input"), send = $("send"), start = $("signin"), gateMsg = $("gate-msg");
  const visit = Math.random().toString(36).slice(2, 6);
  let models = null;               // [{ name, id }] once known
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
  const over = key => (day()[key] || 0) >= LIMITS[{ conv: "convPerDay", msg: "msgPerDay", mail: "mailPerDay" }[key]];

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const timeout = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error("timeout"); })]);

  // ---------- Puter: loaded? signed in? ----------
  async function puterReady() {
    for (let i = 0; i < 60 && !window.puter; i++) await wait(250);       // up to 15 s
    if (!window.puter) {                                                  // try loading it once more
      await new Promise(res => {
        const s = document.createElement("script");
        s.src = "https://js.puter.com/v2/"; s.onload = s.onerror = res;
        document.head.appendChild(s);
      });
      for (let i = 0; i < 20 && !window.puter; i++) await wait(250);
    }
    return !!window.puter;
  }

  function setStart(label, ok) {
    start.textContent = label;
    start.disabled = false;              // never greyed: a tap always does something
    start.dataset.ready = ok ? "1" : "";
  }

  // ---------- which AIs exist right now ----------
  async function loadModels() {
    let live = [];
    try {
      const list = await timeout(puter.ai.listModels(), 6000);
      live = (list || []).map(m => m.id).filter(Boolean);
    } catch (e) {}
    const out = [];
    FAMILIES.forEach(f => {
      let id = null;
      if (live.length) {
        const hits = live.filter(x => f.match.test(x));
        // prefer the light, fast ones; among them the newest-looking name
        hits.sort((a, b) => (/(nano|mini|flash|haiku|small|luna)/i.test(b) - /(nano|mini|flash|haiku|small|luna)/i.test(a)) || b.localeCompare(a, "en", { numeric: true }));
        id = hits[0] || null;
        if (!id) return;                 // that family isn't offered any more
      } else id = f.ids[0];
      out.push({ name: f.name, id, alt: live.length ? [] : f.ids.slice(1) });
    });
    out.push({ name: "Puter's default AI", id: null, alt: [] });   // always works: no model named
    models = out;
  }

  function nextModelIndex() {
    const n = models.length - 1 || 1;     // the default AI is only a fallback, not in rotation
    let i = 0;
    try { i = (parseInt(localStorage.getItem("talknow-model") || "-1", 10) + 1) % n;
          localStorage.setItem("talknow-model", String(i)); }
    catch (e) { i = Math.floor(Math.random() * n); }
    return i;
  }

  // ---------- one call to an AI, with the text streamed into a bubble ----------
  async function callAI(model, msgs, bubble) {
    const opts = { stream: true };
    if (model) opts.model = model;
    const stream = await timeout(puter.ai.chat(msgs, opts), LIMITS.answerMs);
    let answer = "";
    if (stream && typeof stream[Symbol.asyncIterator] === "function") {
      for await (const part of stream) {
        if (!part) continue;
        if (part.type === "error") throw new Error(part.message || "error");
        if (part.text) { answer += part.text; if (bubble) { bubble.textContent = answer; log.scrollTop = log.scrollHeight; } }
      }
    } else answer = plain(stream);
    if (!answer.trim()) throw new Error("empty");
    return answer;
  }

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
    .map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content).join("\n\n");

  function refreshSummary(c) {
    if (c.summarizing) { c.again = true; return c.summarizing; }
    const upTo = c.msgs.length;
    const text = transcript(c).slice(-24000);
    c.summarizing = (async () => {
      for (const m of [null, models[current] && models[current].id]) {   // default AI first, then the chat's AI
        try {
          const res = await timeout(puter.ai.chat(SUMMARY + text, m ? { model: m } : {}), 30000);
          const s = plain(res).trim();
          if (s) { c.summary = s; c.summaryUpTo = upTo; break; }
        } catch (e) {}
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
    if (!said.some(m => m.role === "user")) { c.closed = true; return; }   // nothing written: no email
    c.closed = true;
    // Not leaving: give the summary a few seconds to catch up with the last messages.
    if (!leaving && (c.summaryUpTo || 0) < c.msgs.length) {
      try { await timeout(refreshSummary(c), 12000); } catch (e) {}
    }
    let resume = c.summary || "";
    const missing = c.msgs.slice(c.summaryUpTo || 1).filter(m => m.role !== "system");
    if (!resume) resume = "(Résumé pas prêt à temps, voici l'échange)\n\n" + transcript(c).slice(0, 6000);
    else if (missing.length) resume += "\n\nDerniers messages, pas encore dans le résumé :\n" +
      missing.map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content).join("\n").slice(0, 3000);
    const fields = { resume, ia: c.ai, fin: why, duree: mins(c),
                     messages_du_visiteur: String(said.filter(m => m.role === "user").length),
                     langue_du_navigateur: navigator.language || "?" };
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

  // ---------- read the answers out loud (the browser's own voice, nothing sent anywhere) ----------
  const synth = window.speechSynthesis;
  let speakOn = true;
  try { speakOn = localStorage.getItem("talknow-voice") !== "off"; } catch (e) {}
  function langOf(txt) {
    const ar = (txt.match(/[\u0600-\u06FF]/g) || []).length;
    const lat = (txt.match(/[A-Za-z\u00C0-\u017F]/g) || []).length;
    if (ar > lat) return "ar";
    const fr = (txt.match(/\b(le|la|les|des|est|une|et|je|tu|vous|pas|que|qui|pour|avec|dans|c'est|salut|bonjour|merci|oui|non)\b|ça|[éèêàùç]/gi) || []).length;
    const en = (txt.match(/\b(the|is|and|you|are|of|to|it|that|this|with|for|not|what)\b/gi) || []).length;
    if (fr === en) { const n = (navigator.language || "en").slice(0, 2); return ["ar", "fr"].includes(n) ? n : "en"; }
    return fr > en ? "fr" : "en";
  }
  function voiceFor(L) {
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
  function speak(text) {
    if (!synth || !speakOn) return;
    synth.cancel();
    const clean = text.replace(/```[\s\S]*?```/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/[*#_`>|~]/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    const L = langOf(clean), v = voiceFor(L);
    // short pieces: some phones stop reading after ~15 s of a single utterance
    const parts = clean.match(/[^.!?؟…\n]{1,220}[.!?؟…]*\s*/g) || [clean];
    parts.forEach(t => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = v ? v.lang.replace("_", "-") : { ar: "ar-SA", fr: "fr-FR", en: "en-US" }[L];
      if (v) u.voice = v;
      synth.speak(u);
    });
  }
  function unlockVoice() {             // phones only allow speech after a tap: say nothing, once, during a tap
    if (!synth || unlockVoice.done) return;
    unlockVoice.done = true;
    try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } catch (e) {}
  }
  function showVoice() {
    const b = $("voice"); if (!b) return;
    b.textContent = speakOn ? "🔊" : "🔇";
    b.setAttribute("aria-label", speakOn ? "Voice on: tap to mute" : "Voice off: tap to hear the answers");
    b.setAttribute("aria-pressed", String(speakOn));
  }
  if (synth && synth.getVoices().length === 0 && "onvoiceschanged" in synth) synth.onvoiceschanged = () => {};
  if ($("voice")) {
    if (!synth) $("voice").hidden = true;
    showVoice();
    $("voice").addEventListener("click", () => {
      speakOn = !speakOn;
      try { localStorage.setItem("talknow-voice", speakOn ? "on" : "off"); } catch (e) {}
      if (!speakOn) synth.cancel(); else unlockVoice();
      showVoice();
    });
  }

  // ---------- chat ----------
  function add(text, cls) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    d.textContent = text;            // text only, never HTML
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function showWho() {
    $("who").innerHTML = "AI: <b></b>";
    $("who").querySelector("b").textContent = models[current].name;
  }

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
             started: Date.now(), closed: false, flags: [], cont: !!cont,
             summaryUpTo: cont ? history.length : 0 };
    showWho();
    if (!cont) add("New conversation with " + models[current].name + ". Say hi!", "info");
    input.disabled = send.disabled = false;
    if (!cont) input.focus();
  }

  // Send the message; if this AI fails, the next one answers. The conversation goes on.
  async function ask() {
    const bubble = add("…", "ai");
    const order = [];
    for (let k = 0; k < models.length; k++) order.push((current + k) % models.length);
    for (const i of order) {
      const m = models[i];
      for (const id of [m.id].concat(m.alt)) {
        try {
          bubble.textContent = "…";
          const answer = await callAI(id, history, bubble);
          if (i !== current) {
            current = i; conv.ai = m.name; showWho();
            add("Switched to " + m.name + " (the other AI was busy).", "info");
            log.appendChild(bubble);
          }
          if (id !== m.id) m.id = id;
          history.push({ role: "assistant", content: answer });
          speak(answer);
          refreshSummary(conv);
          return true;
        } catch (e) {
          if (!puter.auth.isSignedIn()) { bubble.remove(); return false; }
        }
      }
    }
    bubble.remove();
    return false;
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
    if (!models) { add("Getting the AIs ready…", "info"); await loadModels(); }
    newConversation();
  }

  start.addEventListener("click", async () => {
    gateMsg.textContent = "";
    unlockVoice();
    if (navigator.webdriver) { gateMsg.textContent = "Automated browsers can't use this chat."; return; }
    if (!start.dataset.ready) {
      setStart("Loading…", false);
      const ok = await puterReady();
      setStart(ok ? "Start chatting" : "Try again", ok);
      if (!ok) gateMsg.textContent = "The AI service didn't load. Check your connection, then tap “Try again”.";
      return;
    }
    try {
      if (!puter.auth.isSignedIn()) await puter.auth.signIn();   // called straight from the tap, so the pop-up is allowed
    } catch (e) {}
    if (!puter.auth.isSignedIn()) {
      gateMsg.textContent = "The sign-in window was closed or blocked. Allow pop-ups for this site if asked, then tap again.";
      return;
    }
    openChat();
  });

  // When the page loads (or comes back from the browser's cache): get the button ready.
  async function prepare() {
    setStart("Loading…", false);
    const ok = await puterReady();
    if (!ok) {
      setStart("Try again", false);
      gateMsg.textContent = "The AI service didn't load. Check your connection, then tap “Try again”.";
      return;
    }
    setStart("Start chatting", true);
    try { if (puter.auth.isSignedIn() && !navigator.webdriver && $("chat").style.display !== "block") openChat(); } catch (e) {}
  }
  window.addEventListener("pageshow", ev => { if (ev.persisted && !conv) prepare(); });
  prepare();

  $("newchat").addEventListener("click", () => { if (synth) synth.cancel(); if (!busy && models) newConversation(); });

  input.addEventListener("input", () => { $("count").textContent = input.value.length + " / " + LIMITS.maxChars; });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); $("form").requestSubmit(); }
  });

  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    if (busy) return;
    if (!conv || conv.closed) {                                  // came back after leaving: carry on
      if (!models) return;
      newConversation(null, true);
      if (!conv) return;
    }
    if ($("website").value) { conv.flags.push("champ piège rempli (robot probable)"); return; }
    const text = input.value.trim().slice(0, LIMITS.maxChars);
    if (!text) return;
    const t = Date.now();
    if (t - lastSent < LIMITS.minGapMs) { add("Slow down a little 🙂", "info"); return; }
    const spam = spamReason(text);
    if (spam) { conv.flags.push("message bloqué : " + spam); add(spam, "info"); return; }
    if (over("msg")) {
      stopChat("That's enough messages for today. Come back tomorrow 🙂");
      endConversation(conv, "Limite de messages du jour atteinte");
      return;
    }
    if (turns >= LIMITS.maxTurns) {
      stopChat("This conversation is over. Tap “New conversation” to talk to another AI.");
      endConversation(conv, "Limite de " + LIMITS.maxTurns + " messages atteinte");
      return;
    }
    unlockVoice(); if (synth) synth.cancel();
    lastSent = t; turns++; bump("msg"); busy = true; send.disabled = true;
    input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars;
    add(text, "me");
    history.push({ role: "user", content: text });
    const ok = await ask();
    if (!ok) {
      history.pop(); turns--;
      input.value = text; $("count").textContent = text.length + " / " + LIMITS.maxChars;
      add(puter.auth.isSignedIn() ? "No AI could answer just now. Your message is back in the box: tap Send again in a moment."
                                  : "You were signed out of Puter. Reload the page to sign in again.", "info");
    }
    busy = false; send.disabled = false; input.focus();
  });
})();
