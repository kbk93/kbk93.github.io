#!/usr/bin/env python3
"""Style and theme written on the labels of the Museum (/arts/museum/). Run by .github/workflows/museum-labels.yml.

A free AI that can see (OVHcloud, no key, same tools as caricature_notes.py) looks at each artwork and picks
one style and one theme in the lists of build/data/museum.json, already written in the three languages.
An answer outside the lists is refused; the Museum then shows the style and theme of the room.
Result: labels.json {src: [style, theme]} on the branch "museum-labels" (one commit, replaced each time).
"style" and "theme" typed by hand in galleries.json (Manage) win and are never touched here.
"""
import json, os, re, subprocess, sys, time, urllib.error
import caricature_notes as ai

BRANCH = "museum-labels"
INFO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "museum.json"), encoding="utf8"))
ASK = "Museum label for this picture. Pick the one style and the one theme that fit best.\nStyles: %s\nThemes: %s\nAnswer only: style | theme"
ASK %= (", ".join(INFO["styles"]), ", ".join(INFO["themes"]))
assert len(ASK) < 1000                 # limit of the free service


def check(t):
    """The answer as "style|theme" (a text: ask() prints it), or None. "Style: x" and "Theme: y" on two lines is fine too."""
    t = re.sub(r"^.*</think>", "", t or "", flags=re.S).lower()
    p = [w.strip(" *\"`.") for w in re.split(r"[|:\n]", t)]
    p = [w for w in p if w not in ("", "style", "theme")]
    return "|".join(p) if len(p) == 2 and p[0] in INFO["styles"] and p[1] in INFO["themes"] else None


def load():
    fresh = f"?t={int(time.time())}"
    g = json.loads(ai.get(ai.RAW + "main/build/data/galleries.json" + fresh))
    cats = json.loads(ai.get(ai.RAW + "main/build/data/categories.json" + fresh))["arts"]
    seen, out = set(), []
    for k in [c["slug"] for c in cats] + ["arts"]:
        for it in g.get(k, {}).get("items", []):
            if it["src"] not in seen:
                seen.add(it["src"])
                out.append(it)
    when = lambda it: (re.search(r"-(\d{8}-\d{6})", it["src"]) or [0, "0"])[1]
    return sorted(out, key=when, reverse=True)


def publish(labels):
    d = "/tmp/museum-labels"
    subprocess.run(["rm", "-rf", d], check=True)
    os.makedirs(d)
    with open(d + "/labels.json", "w", encoding="utf8") as f:
        json.dump(labels, f, ensure_ascii=False, indent=0)
    tok = os.environ.get("GITHUB_TOKEN")
    if not tok:
        return
    sh = lambda *a: subprocess.run(["git", *a], cwd=d, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sh("init", "-q", "-b", BRANCH)
    sh("config", "user.name", "museum-labels-bot")
    sh("config", "user.email", "actions@github.com")
    sh("add", "labels.json")
    sh("commit", "-qm", "Museum labels")
    sh("push", "-qf", f"https://x-access-token:{tok}@github.com/{ai.REPO}.git", BRANCH)


def main():
    try:
        labels = json.loads(ai.get(ai.RAW + BRANCH + f"/labels.json?t={int(time.time())}"))
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise                      # never start again from nothing because of a bad connection
        labels = {}
    items = load()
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
                publish(labels)
                before = dict(labels)
    if labels != before:
        publish(labels)
    print("Done in", round(time.time() - ai.START), "s,", len(labels), "labels")


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
