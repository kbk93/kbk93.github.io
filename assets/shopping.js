// Shopping: search Tunisian online shops from this page.
//
// Everything runs in the visitor's browser. No server, no AI, nothing stored on GitHub:
//  - the visitor signs in with Puter (free), which also lets the page read the shops'
//    search pages through puter.net.fetch (a normal browser page can't, because of CORS),
//  - each shop's search page is read and its products picked out (name, price, picture, link),
//  - the platform with the best results (at least 3 matching products) is shown first,
//  - Karim gets one email per search with every result, through FormSubmit.
//
// Protections: Puter sign-in, a real human gesture before signing in, automated browsers
// refused, honeypot field, limits (searches per day, time between searches, query length,
// emails per day), no links or junk in the query. Results are written as text, never as HTML.
(() => {
  // ---------- shops searched ----------
  // "search" builds the search page address. "card" lists the CSS selectors of one product
  // on that shop. If a shop changes its design, the generic reader below still tries.
  const SHOPS = [
    { id: "jumia", name: "Jumia", site: "jumia.com.tn",
      search: q => "https://www.jumia.com.tn/catalog/?q=" + encodeURIComponent(q),
      card: "article.prd" },
    { id: "mytek", name: "Mytek", site: "mytek.tn",
      search: q => "https://www.mytek.tn/catalogsearch/result/?q=" + encodeURIComponent(q),
      card: ".product-item, li.item.product" },
    { id: "tunisianet", name: "Tunisianet", site: "tunisianet.com.tn",
      search: q => "https://www.tunisianet.com.tn/recherche?controller=search&s=" + encodeURIComponent(q),
      card: "article.product-miniature, .js-product-miniature" },
    { id: "spacenet", name: "SpaceNet", site: "spacenet.tn",
      search: q => "https://spacenet.tn/recherche?controller=search&s=" + encodeURIComponent(q),
      card: "article.product-miniature, .js-product-miniature" },
    { id: "wiki", name: "Wiki", site: "wiki.tn",
      search: q => "https://www.wiki.tn/recherche?controller=search&s=" + encodeURIComponent(q),
      card: "article.product-miniature, .js-product-miniature" }
  ];
  const GENERIC_CARD = "article.product-miniature, .js-product-miniature, .product-item, article.prd, li.product, .product-card, .product-box, .product-layout";

  // Where the emails go (split so address-harvesting bots don't read it).
  const TO = ["karim", "benkhalifa.tn"].join("@");
  const CC = ["karimbenkhalifa", "gmail.com"].join("@");
  const MAIL_URL = "https://formsubmit.co/ajax/" + TO;

  const LIMITS = {
    minChars: 2, maxChars: 80,   // length of what you search
    minGapMs: 10000,             // between two searches
    searchPerDay: 15,            // per browser
    mailPerDay: 20,              // per browser
    minPageMs: 2500,             // a human needs a moment before signing in
    perShop: 12,                 // products read per shop
    shown: 12,                   // products shown in total
    timeoutMs: 15000             // a shop that takes longer is skipped
  };

  const $ = id => document.getElementById(id);
  const loadedAt = Date.now();
  const visit = Math.random().toString(36).slice(2, 6);
  let human = false, busy = false, lastSearch = 0;

  // ---------- daily counters, kept in the visitor's own browser ----------
  function day() {
    const today = new Date().toISOString().slice(0, 10);
    let d = {};
    try { d = JSON.parse(localStorage.getItem("shop-day") || "{}"); } catch (e) {}
    if (d.date !== today) d = { date: today, search: 0, mail: 0 };
    return d;
  }
  function bump(key) {
    const d = day(); d[key] = (d[key] || 0) + 1;
    try { localStorage.setItem("shop-day", JSON.stringify(d)); } catch (e) {}
  }
  const over = key => (day()[key] || 0) >= LIMITS[key === "search" ? "searchPerDay" : "mailPerDay"];

  // ---------- email ----------
  function mail(subject, fields) {
    if (over("mail")) return;
    bump("mail");
    const body = Object.assign({
      _subject: "Shopping · " + subject, _cc: CC, _template: "box", _captcha: "false",
      visite: "#" + visit, heure: new Date().toLocaleString("fr-FR", { timeZone: "Africa/Tunis" })
    }, fields);
    fetch(MAIL_URL, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body) }).catch(() => {});
  }

  // ---------- reading a shop page ----------
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const fold = s => clean(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // "1 299,000 DT", "1.299,000 TND", "1,299.000 TND", "299.000" -> number of dinars
  function price(text) {
    if (text == null) return null;
    let s = String(text).replace(/[^\d.,]/g, "");
    if (!s || !/\d/.test(s)) return null;
    const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
    if (lc > -1 && ld > -1) {
      const dec = lc > ld ? "," : ".";
      s = s.split(dec === "," ? "." : ",").join("").replace(dec, ".");
    } else if (lc > -1) {
      s = s.replace(/,(?=.*,)/g, "").replace(",", ".");
    } else {
      s = s.replace(/\.(?=.*\.)/g, "");
    }
    const n = parseFloat(s);
    return isFinite(n) && n > 0 ? n : null;
  }

  function abs(url, base) {
    if (!url) return "";
    url = url.trim().split(/\s+/)[0];
    if (url.startsWith("data:")) return "";
    try { const u = new URL(url, base); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch (e) { return ""; }
  }

  function pick(card, sels) {
    for (const s of sels) { const el = card.querySelector(s); if (el) return el; }
    return null;
  }

  function fromCard(card, base) {
    const titleEl = pick(card, [".product-title a", "a.product-item-link", ".product-item-link", "h3.name", ".name",
                                ".product-name a", ".product-title", "h2 a", "h3 a", "h2", "h3"]);
    const linkEl = (titleEl && titleEl.closest("a")) || (titleEl && titleEl.querySelector("a")) ||
                   card.querySelector("a.core, a.product-thumbnail, a[href]");
    const name = clean((titleEl && titleEl.textContent) || (linkEl && linkEl.getAttribute("title")) || "");
    const amountEl = card.querySelector("[data-price-amount]");
    const priceEl = pick(card, [".price-final_price .price", ".special-price .price", ".prc", ".product-price-and-shipping .price",
                                "span.price", ".price", "[itemprop=price]", ".product-price"]);
    const value = price(amountEl && amountEl.getAttribute("data-price-amount")) ||
                  price(priceEl && (priceEl.getAttribute("content") || priceEl.textContent));
    const img = card.querySelector("img");
    const pic = img ? abs(img.getAttribute("data-src") || img.getAttribute("data-original") || img.getAttribute("data-lazy-src") ||
                          img.getAttribute("data-full-size-image-url") || img.getAttribute("src") ||
                          img.getAttribute("srcset") || img.getAttribute("data-srcset"), base) : "";
    const link = abs(linkEl && linkEl.getAttribute("href"), base);
    return { name, price: value, pic, link };
  }

  // Products described in the page's structured data (schema.org), when there is some.
  function fromJsonLd(doc, base) {
    const out = [];
    const walk = node => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      const type = [].concat(node["@type"] || []).join(" ");
      if (/Product/.test(type) && node.name) {
        const offer = [].concat(node.offers || [])[0] || {};
        out.push({ name: clean(node.name), price: price(offer.price || offer.lowPrice),
                   pic: abs([].concat(node.image || [])[0] && ([].concat(node.image)[0].url || [].concat(node.image)[0]), base),
                   link: abs(node.url || offer.url, base) });
      }
      if (node.item) walk(node.item);
      ["itemListElement", "@graph"].forEach(k => node[k] && walk(node[k]));
    };
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
      try { walk(JSON.parse(s.textContent)); } catch (e) {}
    });
    return out;
  }

  function readShop(shop, html, base) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    let cards = [...doc.querySelectorAll(shop.card)];
    if (!cards.length) cards = [...doc.querySelectorAll(GENERIC_CARD)];
    let items = cards.map(c => fromCard(c, base));
    if (items.filter(i => i.name && i.price && i.link).length < 3) items = items.concat(fromJsonLd(doc, base));
    const seen = new Set();
    return items.filter(i => i.name && i.price && i.link && !seen.has(i.link) && seen.add(i.link))
                .slice(0, LIMITS.perShop)
                .map(i => Object.assign(i, { shop: shop.name, site: shop.site }));
  }

  async function searchShop(shop, q) {
    const url = shop.search(q);
    const timer = new Promise((_, no) => setTimeout(() => no(new Error("timeout")), LIMITS.timeoutMs));
    try {
      const res = await Promise.race([puter.net.fetch(url, { headers: { "Accept": "text/html" } }), timer]);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const html = await Promise.race([res.text(), timer]);
      return { shop, url, items: readShop(shop, html, url) };
    } catch (e) {
      return { shop, url, items: [], error: e.message || "error" };
    }
  }

  // ---------- choosing the best platform ----------
  // A product "matches" when its name holds every word searched (accents ignored).
  function rank(results, q, budget) {
    const words = fold(q).split(/\s+/).filter(w => w.length > 1);
    const matches = i => { const n = fold(i.name); return words.every(w => n.includes(w)); };
    results.forEach(r => {
      r.items = r.items.filter(i => !budget || i.price <= budget);
      const good = r.items.filter(matches);
      r.good = good.length >= 1 ? good : [];
      r.items.sort((a, b) => a.price - b.price);
      r.good.sort((a, b) => a.price - b.price);
    });
    // Best = most matching products (at least 3), then the cheapest of them.
    const score = r => [r.good.length >= 3 ? 1 : 0, r.good.length, -(r.good[0] ? r.good[0].price : 1e12)];
    const sorted = results.filter(r => r.items.length).sort((a, b) => {
      const x = score(a), y = score(b);
      for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return y[k] - x[k];
      return 0;
    });
    const best = sorted[0] || null;
    if (!best) return { best: null, top: [], more: [] };
    // Best platform: its matching products, topped up with its other products to reach 3.
    let top = best.good.slice(0, 6);
    if (top.length < 3) top = top.concat(best.items.filter(i => !top.includes(i))).slice(0, Math.max(3, top.length));
    // Other platforms: matching products first, cheapest first.
    const rest = sorted.slice(1);
    let more = rest.flatMap(r => r.good);
    if (top.length + more.length < 3) more = more.concat(rest.flatMap(r => r.items.filter(i => !r.good.includes(i))));
    more = more.sort((a, b) => a.price - b.price).slice(0, LIMITS.shown - top.length);
    return { best, top, more };
  }

  // ---------- showing results ----------
  const dt = n => n.toLocaleString("fr-TN", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + " DT";

  function card(item, isBest) {
    const el = document.createElement("article");
    el.className = "sh-item" + (isBest ? " best" : "");
    const fig = document.createElement("button");
    fig.type = "button"; fig.className = "sh-pic"; fig.setAttribute("aria-label", "Preview: " + item.name);
    if (item.pic) {
      const img = document.createElement("img");
      img.src = item.pic; img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
      img.onerror = () => { img.remove(); fig.classList.add("none"); };
      fig.appendChild(img);
    } else fig.classList.add("none");
    fig.addEventListener("click", () => preview(item));
    const body = document.createElement("div");
    body.className = "sh-body";
    const shop = document.createElement("span"); shop.className = "sh-shop"; shop.textContent = item.shop;
    const name = document.createElement("h3"); name.textContent = item.name; name.setAttribute("translate", "no");
    const p = document.createElement("p"); p.className = "sh-price"; p.textContent = dt(item.price);
    const btns = document.createElement("div"); btns.className = "sh-btns";
    const look = document.createElement("button"); look.type = "button"; look.textContent = "Preview";
    look.addEventListener("click", () => preview(item));
    const go = document.createElement("a"); go.className = "btn"; go.href = item.link; go.target = "_blank";
    go.rel = "noopener noreferrer nofollow"; go.textContent = "View on " + item.shop + " ↗";
    btns.append(look, go);
    body.append(shop, name, p, btns);
    el.append(fig, body);
    return el;
  }

  function preview(item) {
    const dlg = $("sh-preview");
    $("pv-img").src = item.pic || ""; $("pv-img").hidden = !item.pic;
    $("pv-shop").textContent = item.shop + " · " + item.site;
    $("pv-name").textContent = item.name;
    $("pv-price").textContent = dt(item.price);
    $("pv-link").href = item.link; $("pv-link").textContent = "Open on " + item.shop + " ↗";
    $("pv-url").textContent = item.link;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function show(ranked, results, q) {
    const out = $("sh-results");
    out.innerHTML = "";
    const total = ranked.top.length + ranked.more.length;
    if (!ranked.best || total === 0) {
      const p = document.createElement("p"); p.className = "sh-empty";
      p.textContent = "Nothing found for “" + q + "”. Try fewer or simpler words, or a higher budget.";
      out.appendChild(p);
    } else {
      const head = document.createElement("div"); head.className = "sh-best";
      const b = ranked.best;
      head.innerHTML = "<span>Best platform</span><b></b><small></small>";
      head.querySelector("b").textContent = b.shop.name;
      head.querySelector("small").textContent = b.good.length + " matching product" + (b.good.length > 1 ? "s" : "") +
        (b.good[0] ? ", from " + dt(b.good[0].price) : "");
      out.appendChild(head);
      const grid = document.createElement("div"); grid.className = "sh-grid";
      ranked.top.forEach(i => grid.appendChild(card(i, true)));
      out.appendChild(grid);
      if (ranked.more.length) {
        const h = document.createElement("h2"); h.textContent = "Also found elsewhere";
        const grid2 = document.createElement("div"); grid2.className = "sh-grid";
        ranked.more.forEach(i => grid2.appendChild(card(i, false)));
        out.append(h, grid2);
      }
    }
    const st = document.createElement("p"); st.className = "sh-status";
    st.textContent = "Shops searched: " + results.map(r =>
      r.shop.name + (r.error ? " (no answer)" : " (" + r.items.length + ")")).join(" · ");
    out.appendChild(st);
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- gate: sign in ----------
  ["pointerdown", "keydown", "touchstart"].forEach(ev =>
    window.addEventListener(ev, () => { human = true; }, { once: true, passive: true }));

  $("agree").addEventListener("change", e => { $("signin").disabled = !e.target.checked; });

  $("signin").addEventListener("click", async () => {
    const msg = $("gate-msg");
    msg.textContent = "";
    if (navigator.webdriver) { msg.textContent = "Automated browsers can't use this page."; return; }
    if (!human || Date.now() - loadedAt < LIMITS.minPageMs) { msg.textContent = "Take a second to read the notice, then try again."; return; }
    try {
      if (!puter.auth.isSignedIn()) await puter.auth.signIn();
      if (!puter.auth.isSignedIn()) return;
      $("gate").hidden = true;
      $("sh-form").hidden = false;
      $("q").focus();
    } catch (e) {
      msg.textContent = "Sign-in was cancelled or blocked. Allow pop-ups for this site and try again.";
    }
  });

  // ---------- the form ----------
  function problem(q) {
    if (q.length < LIMITS.minChars) return "Type at least " + LIMITS.minChars + " characters.";
    if (/(https?:\/\/|www\.|<|>)/i.test(q)) return "Links and code aren't allowed in a search.";
    if (/(.)\1{6,}/.test(q)) return "That looks like keyboard mashing.";
    return "";
  }

  $("sh-form").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("form-msg");
    msg.textContent = "";
    if (busy) return;
    if ($("website").value) return;                                   // honeypot: only bots fill it
    const q = clean($("q").value).slice(0, LIMITS.maxChars);
    const name = clean($("name").value).slice(0, 60);
    const budget = price($("budget").value) || 0;
    const why = problem(q);
    if (why) { msg.textContent = why; return; }
    if (Date.now() - lastSearch < LIMITS.minGapMs) { msg.textContent = "Wait a few seconds between two searches."; return; }
    if (over("search")) { msg.textContent = "That's enough searches for today. Come back tomorrow 🙂"; return; }
    if (!puter.auth.isSignedIn()) { $("sh-form").hidden = true; $("gate").hidden = false; return; }

    busy = true; lastSearch = Date.now(); bump("search");
    $("go").disabled = true; $("go").textContent = "Searching…";
    const N = SHOPS.length, wait = KBKProgress({ id: "shops", real: true, title: ["Searching " + N + " Tunisian shops…", "Recherche dans " + N + " boutiques tunisiennes…", "البحث في " + N + " متاجر تونسية…"], why: ["The bar moves each time a shop answers.", "La barre avance à chaque boutique qui répond.", "يتقدّم الشريط كلما أجاب متجر."] });
    $("sh-results").textContent = "";
    $("sh-results").appendChild(wait.node);

    let answered = 0;
    const results = await Promise.all(SHOPS.map(s => searchShop(s, q).then(r => { wait.set(++answered / N * 100); return r; })));
    await wait.done();
    const ranked = rank(results, q, budget);
    show(ranked, results, q);

    const line = i => i.shop + " · " + dt(i.price) + " · " + i.name + "\n" + i.link;
    mail("« " + q + " » · " + (ranked.best ? ranked.best.shop.name : "aucun résultat"), {
      recherche: q,
      budget_max: budget ? dt(budget) : "(aucun)",
      nom_du_visiteur: name || "(non donné)",
      meilleure_plateforme: ranked.best ? ranked.best.shop.name : "(aucune)",
      resultats_meilleure_plateforme: ranked.top.map(line).join("\n\n") || "(aucun)",
      autres_resultats: ranked.more.map(line).join("\n\n") || "(aucun)",
      boutiques: results.map(r => r.shop.name + " : " + (r.error ? "pas de réponse (" + r.error + ")" : r.items.length + " produits")).join(" · "),
      langue_du_navigateur: navigator.language || "?"
    });

    busy = false;
    $("go").disabled = false; $("go").textContent = "Search";
  });

  $("pv-close").addEventListener("click", () => { const d = $("sh-preview"); if (d.close) d.close(); else d.removeAttribute("open"); });
  $("sh-preview").addEventListener("click", e => { if (e.target === e.currentTarget && e.currentTarget.close) e.currentTarget.close(); });
})();
