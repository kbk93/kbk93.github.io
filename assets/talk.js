// Talk now: chat with an AI through Puter.js (no keys, nothing stored on this site).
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

  const LIMITS = { maxChars: 800, maxTurns: 30, minGapMs: 3000 };

  const $ = id => document.getElementById(id);
  const log = $("log"), input = $("input"), send = $("send");
  let history = [], turns = 0, lastSent = 0, busy = false, modelIndex = 0;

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

  function newConversation(reason) {
    history = [{ role: "system", content: SYSTEM }];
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
      newConversation("That AI stopped answering, so here's another one.");
    }
  }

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
      return;
    }
    lastSent = now; turns++; busy = true; send.disabled = true;
    input.value = ""; $("count").textContent = "0 / " + LIMITS.maxChars;
    add(text, "me");
    await ask(text);
    busy = false; send.disabled = false; input.focus();
  });
})();
