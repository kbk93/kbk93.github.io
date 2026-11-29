// Talk now: chat with an AI through Puter.js (no keys, nothing stored on this site).
// While a conversation goes on, an AI summary of the new messages is emailed to Karim every 5 minutes
// (through FormSubmit), plus a last one when it ends.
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
  const EVERY_MS = 5 * 60 * 1000;   // a summary every 5 minutes while the chat is going on
  let history = [], turns = 0, lastSent = 0, busy = false, modelIndex = 0;
  let conv = null;                   // the conversation in progress

  const mins = c => Math.max(1, Math.round((Date.now() - c.started) / 60000)) + " min";
  const fresh = c => c.msgs.slice(c.upTo).filter(m => m.role !== "system");  // not yet summarized

  function mail(c, fields, keepalive) {
    const body = Object.assign({
      _subject: "Talk now #" + c.id + " · " + fields.etat + " · " + c.ai,
      _cc: CC, _template: "box", _captcha: "false",
      conversation: "#" + c.id, ia: c.ai,
      debut: new Date(c.started).toLocaleString("fr-FR", { timeZone: "Africa/Tunis" }),
      duree: mins(c), messages_visiteur: String(c.msgs.filter(m => m.role === "user").length)
    }, fields);
    return fetch(MAIL_URL, { method: "POST", keepalive: !!keepalive,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body) }).catch(() => {});
  }

  function lines(msgs, maxEach) {
    return msgs.map(m => (m.role === "user" ? "Visiteur : " : "IA : ") + m.content.slice(0, maxEach)).join("\n");
  }

  async function summarize(msgs, isFirst) {
    const prompt = [{ role: "user", content:
      "Résume en français, en 3 à 6 lignes courtes, " + (isFirst ? "cette conversation" : "cette suite de conversation") +
      " entre un visiteur et une IA : chaque sujet abordé, ce que le visiteur voulait, ce que l'IA a répondu. Ne saute aucun échange. " +
      "N'écris aucune donnée personnelle (nom, e-mail, téléphone, adresse). Si ça ressemble à du spam ou une arnaque, dis-le.\n\n" +
      lines(msgs, 1500).slice(0, 12000) }];
    for (let k = 0; k < MODELS.length; k++) {
      try {
        const r = await puter.ai.chat(prompt, { model: MODELS[(modelIndex + k) % MODELS.length].id });
        const t = (typeof r === "string" ? r : (r && r.message && (typeof r.message.content === "string"
          ? r.message.content : (r.message.content || []).map(x => x.text || "").join(""))) || "").trim();
        if (t) return t;
      } catch (e) {}
    }
    return "(Résumé impossible, voici les messages :)\n" + lines(msgs, 300).slice(0, 2500);
  }

  // Sends a summary of what's new since the last email. final = the conversation is over.
  async function report(c, final, why) {
    if (!c || c.closed) return;
    if (c.working) { if (final) c.wantFinal = why || "Fin"; return; }   // finish the current one first
    const msgs = fresh(c);
    const hadExchange = c.msgs.some(m => m.role === "assistant");
    if (final) c.closed = true;
    if (!hadExchange) return;                       // nothing was said: no email
    if (!msgs.length && !final) return;             // nothing new: wait
    c.working = true;
    const upTo = c.msgs.length, isFirst = c.part === 0;
    c.part++;
    const resume = msgs.length ? await summarize(msgs, isFirst) : "(Rien de nouveau depuis le dernier résumé.)";
    c.upTo = upTo; c.lastMail = Date.now(); c.working = false;
    mail(c, { etat: final ? "terminée" : "en cours (résumé " + c.part + ")",
              fin: final ? why : "", resume });
    if (c.wantFinal && !c.closed) report(c, true, c.wantFinal);
  }

  // Every minute: if 5 minutes have passed since the last summary, send one.
  setInterval(() => {
    if (conv && !conv.closed && !busy && Date.now() - conv.lastMail >= EVERY_MS) report(conv, false);
  }, 60 * 1000);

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
    report(conv, true, why || "Le visiteur a commencé une nouvelle conversation");
    history = [{ role: "system", content: SYSTEM }];
    turns = 0;
    modelIndex = nextModelIndex();
    conv = { id: Math.random().toString(36).slice(2, 7), ai: MODELS[modelIndex].name, msgs: history,
             started: Date.now(), lastMail: Date.now(), upTo: 0, part: 0, closed: false, working: false };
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
      newConversation("That AI stopped answering, so here's another one.", "L'IA a cessé de répondre");
    }
  }

  // Visitor leaves the page: no time to ask an AI, so the new messages themselves are sent.
  window.addEventListener("pagehide", () => {
    const c = conv;
    if (!c || c.closed || !c.msgs.some(m => m.role === "assistant")) return;
    c.closed = true;
    const msgs = fresh(c);
    mail(c, { etat: "terminée", fin: "Le visiteur a quitté la page",
              resume: msgs.length ? "(Pas le temps de résumer, voici les derniers messages :)\n" + lines(msgs, 400).slice(0, 4000)
                                  : "(Rien de nouveau depuis le dernier résumé.)" }, true);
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
      report(conv, true, "Limite de " + LIMITS.maxTurns + " messages atteinte");
      return;
    }
    lastSent = now; turns++; busy = true; send.disabled = true;
    input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars;
    add(text, "me");
    await ask(text);
    busy = false; send.disabled = false; input.focus();
  });
})();
