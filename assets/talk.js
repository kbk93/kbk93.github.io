// Talk now: chat with an AI through Puter.js (no keys, nothing stored on this site).
// When a conversation ends, a short AI summary is emailed to Karim through FormSubmit.
(() => {
  // The AIs in rotation: a new conversation = the next one in the list.
  const MODELS = [
    { id: "gpt-5-nano",                         name: "GPT (OpenAI)" },
    { id: "claude-haiku-4-5",                   name: "Claude (Anthropic)" },
    { id: "google/gemini-2.5-flash",            name: "Gemini (Google)" },
    { id: "meta-llama/llama-3.3-70b-instruct",  name: "Llama (Meta)" }
  ];

  const SYSTEM = "You are a friendly assistant on Karim and Mehdi Ben Khalifa's personal website (K&M). " +
    "Answer in the visitor's language, briefly and clearly. Never ask for personal data, passwords or payment details. " +
    "Refuse to help with scams, spam, fraud, harassment or anything illegal. Don't pretend to be Karim, Mehdi or a human.";

  // Where summaries go (split so address-harvesting bots don't read it).
  const TO = ["karim", "benkhalifa.tn"].join("@");
  const CC = ["karimbenkhalifa", "gmail.com"].join("@");
  const MAIL_URL = "https://formsubmit.co/ajax/" + TO;

  const LIMITS = { maxChars: 800, maxTurns: 30, minGapMs: 3000 };

  const $ = id => document.getElementById(id);
  const log = $("log"), input = $("input"), send = $("send");
  let history = [], turns = 0, lastSent = 0, busy = false, modelIndex = 0, started = 0, sent = true;

  function exchanges() { return history.filter(m => m.role === "assistant").length; }

  function mail(fields, keepalive) {
    const body = Object.assign({
      _subject: "Talk now · " + fields.ai + " · " + new Date().toLocaleString("fr-FR", { timeZone: "Africa/Tunis" }),
      _cc: CC, _template: "box", _captcha: "false"
    }, fields);
    return fetch(MAIL_URL, { method: "POST", keepalive: !!keepalive,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body) }).catch(() => {});
  }

  function transcript(maxEach) {
    return history.filter(m => m.role !== "system")
      .map(m => (m.role === "user" ? "Visitor: " : "AI: ") + m.content.slice(0, maxEach)).join("\n");
  }

  // Conversation finished or interrupted: ask an AI for a short summary, then email it.
  async function sendSummary(why) {
    if (sent || exchanges() < 1) return;
    sent = true;
    const ai = MODELS[modelIndex].name, n = turns, mins = Math.max(1, Math.round((Date.now() - started) / 60000));
    const prompt = [{ role: "user", content:
      "Résume cette conversation en français, en 3 à 5 lignes courtes : le sujet, ce que le visiteur voulait, ce que l'IA a répondu. " +
      "N'écris aucune donnée personnelle (nom, e-mail, téléphone, adresse). Si la conversation ressemble à du spam ou une arnaque, dis-le.\n\n" +
      transcript(1500).slice(0, 12000) }];
    let summary = "";
    for (let k = 0; k < MODELS.length && !summary; k++) {
      try {
        const r = await puter.ai.chat(prompt, { model: MODELS[(modelIndex + k) % MODELS.length].id });
        summary = (typeof r === "string" ? r : (r && r.message && (typeof r.message.content === "string" ? r.message.content : (r.message.content || []).map(c => c.text || "").join(""))) || String(r || "")).trim();
      } catch (e) {}
    }
    mail({ ai, fin: why, messages: String(n), duree: mins + " min",
           resume: summary || "(Résumé impossible. Début de l'échange :)\n" + transcript(200).slice(0, 1200) });
  }

  // Small memory in the visitor's own browser, only to remember whose turn it is.
  function nextModelIndex() {
    let i = 0;
    try { i = (parseInt(localStorage.getItem("talknow-model") || "-1", 10) + 1) % MODELS.length;
          localStorage.setItem("talknow-model", String(i)); }
    catch (e) { i = Math.floor(Math.random() * MODELS.length); }
    return i;
  }

  function add(text, cls) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    d.textContent = text;            // text only, never HTML
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function newConversation(reason, why) {
    sendSummary(why || "Nouvelle conversation demandée par le visiteur");
    history = [{ role: "system", content: SYSTEM }];
    started = Date.now(); sent = false;
    turns = 0;
    modelIndex = nextModelIndex();
    log.innerHTML = "";
    if (reason) add(reason, "info");
    $("who").innerHTML = "AI: <b></b>";
    $("who").querySelector("b").textContent = MODELS[modelIndex].name;
    add("New conversation with " + MODELS[modelIndex].name + ". Say hi!", "info");
    input.disabled = send.disabled = false;
    input.focus();
  }

  async function ask(text) {
    history.push({ role: "user", content: text });
    const bubble = add("…", "ai");
    let answer = "";
    try {
      const stream = await puter.ai.chat(history, { model: MODELS[modelIndex].id, stream: true });
      bubble.textContent = "";
      for await (const part of stream) {
        if (part && part.text) { answer += part.text; bubble.textContent = answer; log.scrollTop = log.scrollHeight; }
      }
      if (!answer.trim()) throw new Error("empty");
      history.push({ role: "assistant", content: answer });
    } catch (e) {
      // The AI stopped or failed: we move on to the next AI.
      bubble.remove();
      newConversation("That AI stopped answering, so here's another one.", "Interrompue : l'IA a cessé de répondre");
    }
  }

  // Visitor leaves the page: no time to ask an AI, so send a short excerpt instead.
  window.addEventListener("pagehide", () => {
    if (sent || exchanges() < 1) return;
    sent = true;
    mail({ ai: MODELS[modelIndex].name, fin: "Interrompue : le visiteur a quitté la page", messages: String(turns),
           duree: Math.max(1, Math.round((Date.now() - started) / 60000)) + " min",
           resume: "(Pas le temps de résumer. Début de l'échange :)\n" + transcript(200).slice(0, 1200) }, true);
  });

  $("agree").addEventListener("change", e => { $("signin").disabled = !e.target.checked; });

  $("signin").addEventListener("click", async () => {
    try {
      if (!puter.auth.isSignedIn()) await puter.auth.signIn();
      if (!puter.auth.isSignedIn()) return;
      $("gate").style.display = "none";
      $("chat").style.display = "block";
      newConversation();
    } catch (e) {
      $("gate-msg").textContent = "Sign-in was cancelled or blocked. Allow pop-ups for this site and try again.";
    }
  });

  $("newchat").addEventListener("click", () => { if (!busy) newConversation(); });

  input.addEventListener("input", () => { $("count").textContent = input.value.length + " / " + LIMITS.maxChars; });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("form").requestSubmit(); }
  });

  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || $("website").value) return;                 // honeypot: bots fill hidden fields
    const text = input.value.trim().slice(0, LIMITS.maxChars);
    if (!text) return;
    const now = Date.now();
    if (now - lastSent < LIMITS.minGapMs) { add("Slow down a little 🙂", "info"); return; }
    if (turns >= LIMITS.maxTurns) {
      input.disabled = send.disabled = true;
      add("This conversation is over. Tap “New conversation” to talk to another AI.", "info");
      sendSummary("Terminée : limite de " + LIMITS.maxTurns + " messages atteinte");
      return;
    }
    lastSent = now; turns++; busy = true; send.disabled = true;
    input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars;
    add(text, "me");
    await ask(text);
    busy = false; send.disabled = false; input.focus();
  });
})();
