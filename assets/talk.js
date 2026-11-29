// Talk now: chat with an AI through Puter.js (no keys, nothing stored on this site).
// Karim is told everything by email (through FormSubmit), as it happens:
//   1. someone signs in to the chat (even if they never write anything),
//   2. every message from the visitor, with the AI's answer,
//   3. the end of each conversation, with the full conversation and a short AI summary.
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

  // Where the emails go (split so address-harvesting bots don't read it).
  const TO = ["karim", "benkhalifa.tn"].join("@");
  const CC = ["karimbenkhalifa", "gmail.com"].join("@");
  const MAIL_URL = "https://formsubmit.co/ajax/" + TO;

  const LIMITS = { maxChars: 800, maxTurns: 30, minGapMs: 3000 };

  const $ = id => document.getElementById(id);
  const log = $("log"), input = $("input"), send = $("send");
  const visit = Math.random().toString(36).slice(2, 6);   // one visit can hold several conversations
  let history = [], turns = 0, lastSent = 0, busy = false, modelIndex = 0, conv = null, convCount = 0;

  const now = () => new Date().toLocaleString("fr-FR", { timeZone: "Africa/Tunis" });
  const mins = c => Math.max(1, Math.round((Date.now() - c.started) / 60000)) + " min";
  const lines = (msgs, maxEach) => msgs.filter(m => m.role !== "system")
    .map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content.slice(0, maxEach)).join("\n\n");

  function mail(subject, fields, keepalive) {
    const body = Object.assign({
      _subject: "Talk now · " + subject, _cc: CC, _template: "box", _captcha: "false",
      visite: "#" + visit, heure: now()
    }, fields);
    if (keepalive && navigator.sendBeacon) {             // page closing: the browser sends it even after leaving
      const fd = new FormData();
      Object.keys(body).forEach(k => fd.append(k, body[k]));
      if (navigator.sendBeacon(MAIL_URL, fd)) return Promise.resolve();
    }
    return fetch(MAIL_URL, { method: "POST", keepalive: !!keepalive,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body) }).catch(() => {});
  }

  async function summarize(msgs) {
    const prompt = [{ role: "user", content:
      "Résume en français, en 3 à 5 lignes courtes, cette conversation entre un visiteur et une IA : " +
      "les sujets abordés, ce que le visiteur voulait, ce que l'IA a répondu. Si ça ressemble à du spam ou une arnaque, dis-le.\n\n" +
      lines(msgs, 1500).slice(0, 12000) }];
    for (let k = 0; k < MODELS.length; k++) {
      try {
        const r = await puter.ai.chat(prompt, { model: MODELS[(modelIndex + k) % MODELS.length].id });
        const t = (typeof r === "string" ? r : (r && r.message && (typeof r.message.content === "string"
          ? r.message.content : (r.message.content || []).map(x => x.text || "").join(""))) || "").trim();
        if (t) return t;
      } catch (e) {}
    }
    return "(Résumé impossible.)";
  }

  // End of a conversation: one last email with everything. quick = page closing, no time for a summary.
  async function endConversation(c, why, quick) {
    if (!c || c.closed) return;
    c.closed = true;
    const said = c.msgs.filter(m => m.role !== "system");
    const fields = { conversation: c.label, ia: c.ai, fin: why, duree: mins(c),
                     messages_visiteur: String(said.filter(m => m.role === "user").length) };
    if (!said.length) {
      return mail(c.label + " terminée sans message", Object.assign(fields, { conversation_complete: "(Le visiteur n'a rien écrit.)" }), quick);
    }
    fields.conversation_complete = lines(said, 4000).slice(0, 30000);
    if (!quick) fields.resume = await summarize(said);
    return mail(c.label + " terminée · " + c.ai, fields, quick);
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
    endConversation(conv, why || "Le visiteur a commencé une nouvelle conversation");
    history = [{ role: "system", content: SYSTEM }];
    turns = 0;
    modelIndex = nextModelIndex();
    convCount++;
    conv = { label: "#" + visit + "-" + convCount, ai: MODELS[modelIndex].name, msgs: history,
             started: Date.now(), closed: false };
    log.innerHTML = "";
    if (reason) add(reason, "info");
    $("who").innerHTML = "AI: <b></b>";
    $("who").querySelector("b").textContent = MODELS[modelIndex].name;
    add("New conversation with " + MODELS[modelIndex].name + ". Say hi!", "info");
    input.disabled = send.disabled = false;
    input.focus();
  }

  async function ask(text) {
    const c = conv;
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
      mail(c.label + " · message " + turns + " · " + c.ai,
           { conversation: c.label, ia: c.ai, visiteur: text, reponse_ia: answer.slice(0, 8000) });
    } catch (e) {
      // The AI stopped or failed: Karim still gets the message, and we move on to the next AI.
      mail(c.label + " · message " + turns + " sans réponse · " + c.ai,
           { conversation: c.label, ia: c.ai, visiteur: text, reponse_ia: "(L'IA n'a pas répondu.)" });
      bubble.remove();
      newConversation("That AI stopped answering, so here's another one.", "L'IA a cessé de répondre");
    }
  }

  // Visitor leaves the page: the last email goes out straight away, with the full conversation.
  window.addEventListener("pagehide", () => endConversation(conv, "Le visiteur a quitté la page", true));

  $("agree").addEventListener("change", e => { $("signin").disabled = !e.target.checked; });

  $("signin").addEventListener("click", async () => {
    try {
      if (!puter.auth.isSignedIn()) await puter.auth.signIn();
      if (!puter.auth.isSignedIn()) return;
      mail("#" + visit + " · quelqu'un s'est connecté", {
        evenement: "Un visiteur s'est connecté au chat.",
        langue_du_navigateur: navigator.language || "?",
        venu_de: document.referrer || "(lien direct)"
      });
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
    const t = Date.now();
    if (t - lastSent < LIMITS.minGapMs) { add("Slow down a little 🙂", "info"); return; }
    if (turns >= LIMITS.maxTurns) {
      input.disabled = send.disabled = true;
      add("This conversation is over. Tap “New conversation” to talk to another AI.", "info");
      endConversation(conv, "Limite de " + LIMITS.maxTurns + " messages atteinte");
      return;
    }
    lastSent = t; turns++; busy = true; send.disabled = true;
    input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars;
    add(text, "me");
    await ask(text);
    busy = false; send.disabled = false; input.focus();
  });
})();
