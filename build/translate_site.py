#!/usr/bin/env python3
"""Ready-made translations of the whole site. Run by .github/workflows/translations.yml.

The real pages are opened in Chrome, in each language, with the site's own engine (assets/i18n.js):
whatever it does not know yet is asked to Google's free translator, once. What each page needed is written to
  core.<lang>.json       menus, cards, lists and small pages, used everywhere
  p/<page>.<lang>.json   the long text of one page (articles, caricature notes…)
on the branch "translations" (a single commit, replaced each time, so nothing piles up).
Old translations are reused: only new or changed texts are asked for. No key, no cost.
Usage: python3 build/translate_site.py OUT_DIR   (OUT_DIR may already hold the previous files)
"""
import functools, glob, http.server, json, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1])
LANGS = ["fr", "ar", "en"]                # "en" only matters for the Arabic and French pages
SKIP = {"admin", "manage", "kbk-affaires", "compteur"}
ALLOWED = re.compile(r"^https://(translate\.googleapis\.com|clients5\.google\.com)/|/caricature-notes/notes\.json")
VERSION = 2                               # +1 = forget every translation and ask for all of them again
BUDGET = 50 * 60
MAX_CORE = 1200                           # a page needing more characters than this alone gets its own file
START = time.time()


def pages():
    out = []
    for f in sorted(glob.glob("**/index.html", root_dir=ROOT, recursive=True)):
        if f.split("/")[0] in SKIP or "/assets/i18n.js" not in open(os.path.join(ROOT, f), encoding="utf8").read():
            continue
        out.append("/" + f[:-len("index.html")])
    return sorted(out, key=lambda p: (p.count("/"), p))   # main pages first


def name(path):                            # same rule as `file` in assets/i18n.js
    return re.sub(r"[^A-Za-z0-9_-]+", "_", path.strip("/")) or "home"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def visit(l, base, known, old, need, missed):
    blocked = False
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        for path in pages():
            late = blocked or time.time() - START > BUDGET
            ctx = b.new_context(viewport={"width": 412, "height": 900}, locale="en-US")
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) or ALLOWED.search(r.request.url) else r.abort())
            if late:                   # only what is already known, no more questions
                ctx.route(re.compile(r"google"), lambda r: r.abort())
            ctx.add_init_script("window.__I18N_SEED=%s;try{localStorage.setItem('kbk-lang','%s')}catch(e){}" % (json.dumps({l: known}), l))
            pg, t0 = ctx.new_page(), time.time()
            try:
                pg.goto(base + path, wait_until="load", timeout=30000)
                if re.match(r"/(caricatures|arts|arts/inspirations)/[^/]+/$", path) and path not in ("/arts/inspirations/", "/arts/museum/"):
                    try:
                        pg.wait_for_function("window.__I18N_NOTES", timeout=8000)
                    except Exception:
                        print("  no notes on", path)
                pg.evaluate("ABi18n.want((window.__I18N_NOTES||[]).concat([].map.call(document.querySelectorAll('[data-caption]'),a=>a.getAttribute('data-caption'))))")
                end = time.time() + (2 if late else 150)
                while time.time() < end:
                    pg.wait_for_timeout(250)
                    if not pg.evaluate("ABi18n.busy()"):
                        break
                    if pg.evaluate("ABi18n.failed()"):
                        blocked = True
                        print("  the translator refuses:", pg.evaluate("window.__I18N_ERR"))
                        break
                left = pg.evaluate("ABi18n.busy()")
                if left and not late and pg.evaluate("window.__I18N_ERR"):
                    blocked = True     # refused for more than two minutes: the next run goes on
                    print("  the translator refuses:", pg.evaluate("window.__I18N_ERR"))
                got = pg.evaluate("ABi18n.used()")
                print(f"  {l} {path} {len(got)} texts, {time.time() - t0:.1f} s" + (f", {left} missing" if left else ""))
                need[name(path)] = got
                known.update(got)
                if left:
                    missed.append((l, path))
            except Exception as e:
                print("  ", l, path, repr(e)[:160])
                missed.append((l, path))
                if name(path) in old:
                    need[name(path)] = old[name(path)]
            ctx.close()
        print(l, len(known), "texts,", round(time.time() - START), "s")
        b.close()


def main():
    known = {l: {} for l in LANGS}
    old = {l: {} for l in LANGS}           # page → its previous dictionary, kept if the page can't be read today
    try:
        same = json.load(open(OUT + "/version.json")) == VERSION
    except (OSError, ValueError):
        same = False
    for f in glob.glob(OUT + "/**/*.json", recursive=True) if same else []:
        if f.endswith("version.json"):
            continue
        l = f.rsplit(".", 2)[1]
        if l in known:
            d = json.load(open(f, encoding="utf8"))
            known[l].update(d)
            old[l][os.path.basename(f).rsplit(".", 2)[0]] = d
    print("already known:", {l: len(v) for l, v in known.items()})
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_port}"
    need, missed = {l: {} for l in LANGS}, []

    def one(l):                            # one language = one browser, the three at the same time
        try:
            visit(l, base, known[l], old[l], need[l], missed)
        except Exception as e:
            print("!!", l, repr(e)[:300])
            missed.append((l, "all"))
        for n, d in old[l].items():        # nothing already translated is lost by a bad run
            if (l, "all") in missed and n != "core":
                need[l].setdefault(n, d)

    ts = [threading.Thread(target=one, args=(l,)) for l in LANGS]
    [t.start() for t in ts]
    [t.join() for t in ts]
    if not all(need[l] for l in LANGS):
        sys.exit("a language is missing: the previous translations stay online")
    for f in glob.glob(OUT + "/**/*.json", recursive=True):
        os.remove(f)
    os.makedirs(OUT + "/p", exist_ok=True)
    dump = lambda f, d: json.dump(d, open(os.path.join(OUT, f), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    dump("version.json", VERSION)
    for l in LANGS:
        times = {}
        for d in need[l].values():
            for k in d:
                times[k] = times.get(k, 0) + 1
        core = dict(old[l].get("core", {})) if any(m[0] == l for m in missed) else {}
        for n, d in need[l].items():
            own = {k: v for k, v in d.items() if times[k] < 2}
            if sum(map(len, own.values())) <= MAX_CORE:
                core.update(d)
                own = {}
            else:
                core.update({k: v for k, v in d.items() if k not in own})
            if own:
                dump(f"p/{n}.{l}.json", own)
        dump(f"core.{l}.json", core)
        print(l, "core:", len(core), "texts,", os.path.getsize(f"{OUT}/core.{l}.json") // 1024, "KB")
    print("incomplete pages:", len(missed), missed[:20])


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
