// Teaching: request form for online lessons (Revit, SketchUp, Photoshop, AutoCAD).
//
// The request is emailed to Karim through FormSubmit (karim@benkhalifa.tn, copy to Gmail).
// Nothing is stored on this site. There is no server, so every check below runs in the
// visitor's browser, and FormSubmit adds its own spam filter on its side:
//  - FormSubmit "_honey" field + a second hidden field: only bots fill them
//  - FormSubmit "_blacklist": the email is dropped by FormSubmit if it contains spam words
//  - automated browsers (navigator.webdriver) are refused
//  - a real human gesture (touch, click or key) and a minimum time on the page
//  - a small sum to solve, different each time (the captcha)
//  - strict checks: names, email (throwaway addresses refused), phone number
//  - the message may not contain links, spam words or keyboard mashing
//  - limits per browser: one request every 10 minutes, 2 per day, never the same twice
(() => {
  const TO = ["karim", "benkhalifa.tn"].join("@");          // split so harvesting bots don't read it
  const CC = ["karimbenkhalifa", "gmail.com"].join("@");
  const MAIL_URL = "https://formsubmit.co/ajax/" + TO;

  const LIMITS = { minPageMs: 8000, gapMs: 10 * 60 * 1000, perDay: 2, maxMsg: 600 };

  const SPAM = ["bitcoin", "crypto", "casino", "betting", "forex", "viagra", "cialis", "loan", "seo",
    "backlink", "guest post", "investment", "investor", "telegram", "whatsapp me", "gift card",
    "lottery", "inheritance", "beneficiary",
    "escort", "porn", "promotion", "marketing services", "web traffic", "ranking"];

  const THROWAWAY = ["mailinator.", "yopmail.", "guerrillamail.", "10minutemail.", "tempmail.", "temp-mail.",
    "trashmail.", "getnada.", "sharklasers.", "dispostable.", "maildrop.", "throwawaymail.", "fakeinbox.",
    "mintemail.", "mohmal.", "emailondeck.", "spamgourmet.", "mailnesia.", "tempinbox.", "burnermail."];

  const $ = id => document.getElementById(id);
  const form = $("tc-form"), msg = $("tc-msg"), done = $("tc-done"), btn = $("tc-send");
  if (!form) return;
  const loadedAt = Date.now();
  let human = false, a = 0, b = 0;

  ["pointerdown", "keydown", "touchstart"].forEach(ev =>
    document.addEventListener(ev, e => { if (e.isTrusted) human = true; }, { passive: true }));

  function newSum() {
    a = 2 + Math.floor(Math.random() * 8);
    b = 1 + Math.floor(Math.random() * 9);
    $("tc-sum").textContent = a + " + " + b;
    $("tc-check").value = "";
  }
  newSum();

  // ---------- small counters, kept in the visitor's own browser ----------
  function state() {
    const today = new Date().toISOString().slice(0, 10);
    let s = {};
    try { s = JSON.parse(localStorage.getItem("teaching-req") || "{}"); } catch (e) {}
    if (s.date !== today) s = { date: today, n: 0, last: s.last || 0, sent: s.sent || [] };
    return s;
  }
  function save(s) { try { localStorage.setItem("teaching-req", JSON.stringify(s)); } catch (e) {} }

  const clean = v => (v || "").replace(/\s+/g, " ").trim();
  const NAME_RE = /^[\p{L}][\p{L}\p{M}' .-]{1,39}$/u;
  const MAIL_RE = /^[^\s@<>()]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

  function problem(d) {
    if (navigator.webdriver) return "Automated browsers can't send this form.";
    if (!human || Date.now() - loadedAt < LIMITS.minPageMs) return "Please take a moment to fill in the form.";
    if ($("tc-website").value || form.querySelector("[name=_honey]").value) return "Something went wrong.";
    if (!NAME_RE.test(d.first) || !NAME_RE.test(d.last)) return "Please write your real first and last name (letters only).";
    if (!MAIL_RE.test(d.email)) return "That email address doesn't look right.";
    if (THROWAWAY.some(t => d.email.toLowerCase().includes("@" + t) || d.email.toLowerCase().includes("." + t)))
      return "Please use your usual email address, not a throwaway one.";
    const digits = d.phone.replace(/[\s().-]/g, "");
    if (!/^\+?\d{8,15}$/.test(digits)) return "Please write a phone number with 8 to 15 digits (with the country code if you're abroad).";
    if (!d.soft.length) return "Pick at least one software.";
    if (d.note.length > LIMITS.maxMsg) return "Your message is too long.";
    const all = (d.note + " " + d.first + " " + d.last).toLowerCase();
    if (/(https?:\/\/|www\.|\.(com|net|org|ru|xyz|io|biz)\b)/i.test(d.note)) return "Links aren't allowed in the message.";
    if (SPAM.some(w => new RegExp("\\b" + w + "\\b").test(all))) return "Your message was flagged as spam. Please rephrase it.";
    if (/(.)\1{9,}/.test(d.note) || /[bcdfghjklmnpqrstvwxz]{8,}/i.test(d.note)) return "That looks like keyboard mashing.";
    if (parseInt($("tc-check").value, 10) !== a + b) { newSum(); return "The sum is wrong. Try the new one."; }
    if (!$("tc-agree").checked) return "Please tick the box to accept the notice.";
    const s = state();
    if (s.n >= LIMITS.perDay) return "You've already sent 2 requests today. Karim will reply by email.";
    if (Date.now() - s.last < LIMITS.gapMs) return "You've just sent a request. Please wait a few minutes.";
    if (s.sent.includes(d.key)) return "You've already sent this request.";
    return "";
  }

  form.addEventListener("submit", async ev => {
    ev.preventDefault();
    msg.textContent = "";
    const d = {
      first: clean($("tc-first").value), last: clean($("tc-last").value),
      email: clean($("tc-email").value), phone: clean($("tc-phone").value),
      soft: [...form.querySelectorAll("input[name=soft]:checked")].map(x => x.value),
      level: $("tc-level").value, note: ($("tc-note").value || "").trim()
    };
    d.key = (d.email + "|" + d.soft.join(",")).toLowerCase();
    const why = problem(d);
    if (why) { msg.textContent = why; return; }

    btn.disabled = true; btn.textContent = "Sending…";
    const wait = KBKProgress({ id: "teaching", est: 3000, small: true, title: ["Sending your request…", "Envoi de votre demande…", "جارٍ إرسال طلبك…"] });
    btn.after(wait.node);
    const body = {
      _subject: "Teaching · " + d.soft.join(", ") + " · " + d.first + " " + d.last,
      _cc: CC, _template: "table", _captcha: "false", _honey: "",
      _blacklist: SPAM.join(", "),
      prenom: d.first, nom: d.last, email: d.email, telephone: d.phone,
      logiciels: d.soft.join(", "), niveau: d.level,
      message: d.note || "(aucun)",
      heure: new Date().toLocaleString("fr-FR", { timeZone: "Africa/Tunis" }),
      langue_du_navigateur: navigator.language || ""
    };
    try {
      const r = await fetch(MAIL_URL, { method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === "false") throw new Error(j.message || "send failed");
      const s = state(); s.n++; s.last = Date.now(); s.sent = s.sent.concat(d.key).slice(-10); save(s);
      form.hidden = true; done.hidden = false;
      done.querySelector("b").textContent = d.first;
      done.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (e) {
      msg.textContent = "The request couldn't be sent. Please try again in a few minutes.";
      newSum();
    } finally {
      wait.learn(); wait.stop();
      btn.disabled = false; btn.textContent = "Send my request";
    }
  });

  $("tc-note").addEventListener("input", () => {
    $("tc-count").textContent = $("tc-note").value.length + " / " + LIMITS.maxMsg;
  });
})();
