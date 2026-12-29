#!/usr/bin/env python3
"""Titles, and style and theme written on the labels of the Museum (/arts/museum/). Run by .github/workflows/museum-labels.yml.

A free AI that can see (OVHcloud, no key, same tools as caricature_notes.py) looks at each artwork and picks
one style and one theme in the lists of build/data/museum.json, already written in the three languages.
An answer outside the lists is refused; the Museum then shows the style and theme of the room.
Result: labels.json {src: [style, theme]} on the branch "museum-labels" (one commit, replaced each time).
Titles: every artwork and caricature posted without one gets a short title the same way: titles.json {src: title},
same branch, read by assets/museum.js and ticker.js. A title typed in Manage always wins.
"style" and "theme" typed by hand in galleries.json (Manage) win and are never touched here.
"""
import json, os, re, subprocess, sys, time, urllib.error
import caricature_notes as ai

BRANCH = "museum-labels"
INFO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "museum.json"), encoding="utf8"))
ASK = "Museum label for this picture. Pick the one style and the one theme that fit best.\nStyles: %s\nThemes: %s\nAnswer only: style | theme"
ASK %= (", ".join(INFO["styles"]), ", ".join(INFO["themes"]))
assert len(ASK) < 1000                 # limit of the free service
NAME = """Give this picture a short title, like in a museum: 2 to 4 words, in English, plain and precise, a little witty if the picture is funny.
Say what is really there. No quotation marks, no full stop, no colon, no name of a real person or brand. Never mention AI, an artist, a blank face or the logo.
Good examples: The Orange Grove. Two Cups. Mona Lisa's Heatwave. Sofa Therapy.
%sAnswer with the title only."""
NOT_A_TITLE = re.compile(r"\b(untitled|title|image|picture|caricature|cartoon|artwork|logo|faceless|blank|sorry|cannot|can't|israel\w*)\b|[|*#{}<>:\n]|[\u4e00-\u9fff]", re.I)


def untitled(it):
    """No title, or only a name given by the phone or an old import (same rule as title() in assets/museum.js)."""
    t = (it.get("title") or "").strip()
    return not t or bool(re.match(r"(artwork|\w+ caricature) [\w.]+$|[a-f0-9#]{12,}|(img|dsc|pxl|image|photo|screenshot)[ _-]*\d+", t, re.I))


def short(t):
    """The answer as a title of 1 to 6 words, or None."""
    t = re.sub(r"^.*</think>", "", t or "", flags=re.S).strip().strip("\"'\u201c\u201d.` ").strip()
    return t if 3 <= len(t) <= 40 and len(t.split()) <= 6 and not NOT_A_TITLE.search(t) else None


def check(t):
    """The answer as "style|theme" (a text: ask() prints it), or None. "Style: x" and "Theme: y" on two lines is fine too."""
    t = re.sub(r"^.*</think>", "", t or "", flags=re.S).lower()
    p = [w.strip(" *\"`.") for w in re.split(r"[|:\n]", t)]
    p = [w for w in p if w not in ("", "style", "theme")]
    return "|".join(p) if len(p) == 2 and p[0] in INFO["styles"] and p[1] in INFO["themes"] else None


def load(kind="arts"):
    fresh = f"?t={int(time.time())}"
    g = json.loads(ai.get(ai.RAW + "main/build/data/galleries.json" + fresh))
    cats = json.loads(ai.get(ai.RAW + "main/build/data/categories.json" + fresh))[kind]
    if kind == "caricatures":          # same private themes as the notes
        cats = [c for c in cats if c["slug"] not in ai.NO_NOTE and not c.get("lock")]
    seen, out = set(), []
    for k in [c["slug"] for c in cats] + (["arts"] if kind == "arts" else []):
        for it in g.get(k, {}).get("items", []):
            if it["src"] not in seen:
                seen.add(it["src"])
                out.append(it)
    when = lambda it: (re.search(r"-(\d{8}-\d{6})", it["src"]) or [0, "0"])[1]
    return sorted(out, key=when, reverse=True)


def publish(labels, titles):
    d = "/tmp/museum-labels"
    subprocess.run(["rm", "-rf", d], check=True)
    os.makedirs(d)
    with open(d + "/labels.json", "w", encoding="utf8") as f:
        json.dump(labels, f, ensure_ascii=False, indent=0)
    with open(d + "/titles.json", "w", encoding="utf8") as f:
        json.dump(titles, f, ensure_ascii=False, indent=0)
    tok = os.environ.get("GITHUB_TOKEN")
    if not tok:
        return
    sh = lambda *a: subprocess.run(["git", *a], cwd=d, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sh("init", "-q", "-b", BRANCH)
    sh("config", "user.name", "museum-labels-bot")
    sh("config", "user.email", "actions@github.com")
    sh("add", "labels.json", "titles.json")
    sh("commit", "-qm", "Museum labels")
    sh("push", "-qf", f"https://x-access-token:{tok}@github.com/{ai.REPO}.git", BRANCH)


def saved(name):
    try:
        return json.loads(ai.get(ai.RAW + BRANCH + f"/{name}?t={int(time.time())}"))
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise                      # never start again from nothing because of a bad connection
        return {}


def name_all(items, labels):
    """Titles first: they are what visitors read. Returns {src: title}."""
    old = saved("titles.json")
    need = {it["src"]: it for it in items if untitled(it)}
    titles = {k: v for k, v in old.items() if k in need}
    todo = [it for k, it in need.items() if k not in titles]
    print(len(todo), "titles to write,", len(titles), "written")
    misses = 0
    for it in todo:
        if time.time() - ai.START > ai.BUDGET / 2 or misses >= 3:
            break
        print(it["src"])
        try:
            pic = ai.picture(it["src"])
        except Exception as e:
            print("   picture:", repr(e)[:140])
            continue
        cap = " ".join((it.get("caption") or "").split())[:120]
        ask = NAME % (f"Its author's caption: {cap}\n" if cap else "")
        got = ai.ask(ai.SEERS, [{"type": "text", "text": ask}, {"type": "image_url", "image_url": {"url": pic}}], short)
        misses = 0 if got else misses + 1
        if got:
            titles[it["src"]] = got
            publish(labels, titles)
    if titles != old:
        publish(labels, titles)
    return titles


def main():
    if os.environ.get("TRY"):          # Actions > Run workflow > an image's path: shows the title it would get, saves nothing
        pic = ai.picture(os.environ["TRY"])
        print("TITLE:", ai.ask(ai.SEERS, [{"type": "text", "text": NAME % ""}, {"type": "image_url", "image_url": {"url": pic}}], short))
        return
    labels = saved("labels.json")
    items = load()
    titles = name_all(items + load("caricatures"), labels)
    live = {it["src"] for it in items}
    before = dict(labels)
    labels = {k: v for k, v in labels.items() if k in live}
    todo = [it for it in items if it["src"] not in labels and it["src"] not in INFO.get("pieces", {}) and not (it.get("style") and it.get("theme"))]
    print(len(todo), "to do,", len(labels), "done")
    fresh = misses = 0
    for it in todo:
        if time.time() - ai.START > ai.BUDGET or misses >= 3:
            break                      # time is up, or the free service is away: the next run goes on
        print(it["src"])
        try:
            pic = ai.picture(it["src"])
        except Exception as e:
            print("   picture:", repr(e)[:140])
            continue
        got = ai.ask(ai.SEERS, [{"type": "text", "text": ASK}, {"type": "image_url", "image_url": {"url": pic}}], check)
        misses = 0 if got else misses + 1
        if got:
            labels[it["src"]] = got.split("|")
            fresh += 1
            if fresh % 5 == 0:
                publish(labels, titles)
                before = dict(labels)
    if labels != before:
        publish(labels, titles)
    print("Done in", round(time.time() - ai.START), "s,", len(labels), "labels")


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
