#!/usr/bin/env python3
"""Notes under every picture that opens full screen (Caricatures, Arts, Inspirations), written by free AIs. Run by .github/workflows/caricature-notes.yml.

Every picture without a note gets one, in two steps, with OVHcloud's open AIs (no key, no account,
1000 characters per request, a few requests per minute): one that can see reads the picture, another
writes the note from that reading and Karim's caption. If an AI is busy or gone, the next one is tried.
The result, notes.json {src: note}, goes to the branch "caricature-notes" (a single commit, replaced
each time, so nothing piles up) and is read by assets/site.js and manage/manage.js.
A note kept in galleries.json (field "note") always wins and is never touched here.
"""
import base64, io, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from PIL import Image

OVH = "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1"
REPO = os.environ.get("GITHUB_REPOSITORY", "kbk93/kbk93.github.io")
RAW = f"https://raw.githubusercontent.com/{REPO}/"
BRANCH = "caricature-notes"
MAX = 500                         # characters, never more
BUDGET = 100 * 60                 # seconds for one run; the next one goes on
NO_NOTE = {"daft", "intimate"}    # themes left without automatic titles (museum_labels.py); notes go everywhere
# Best first; the names are searched in the live list, so a new version is picked up by itself
SEERS = [r"qwen.*vl.*72", r"qwen.*vl", r"mistral-(small|medium)|pixtral", r"gemma-\d", r"llama-4", r"omni"]
WRITERS = [r"deepseek", r"qwen3\.\d-27", r"mistral-(small|medium|large)", r"gpt-oss-120", r"llama-?3.*70", r"qwen3\.\d", r"gemma-\d"]
NEVER = r"guard|embed|bge|transl|summar|tts|whisper|ocr|coder|diffusion|gemma2"
START = time.time()

SEE = ("Read this cartoon for someone who can't see it. First the exact words of its title and speech bubbles, "
       "then who is there and what happens, plainly. 60 words at most. Ignore blank faces and the purple logo.")
WRITE = """You write dry museum-style labels for cartoons. The reader already sees the cartoon, so never describe it or repeat its words. Say something true and wry about the everyday habit behind it, then end on a deadpan remark. English, 2 or 3 short sentences, 35 to 50 words. No exclamation marks, dashes, moral, invented facts or real names. Respect religion.
Example, for a man facing a spam e-mail: "One click to subscribe, an essay to leave. Writing back only proves the address works. The unsubscribe button exists. Hiding it is the business model."
Cartoon: %s
Its author's caption: %s
Answer with the label only."""
SEE_ART = ("Describe this picture for someone who can't see it: who or what is there, what happens, the main colours, "
           "the technique. Plain words, 60 words at most. Ignore the K-shaped logo. Don't guess the artist.")
WRITE_ART = """You write dry museum-style labels for pictures. The reader already sees the picture, so don't list what is in it. Pick one detail and say something true, simple and a little amused about it, then end on a deadpan remark. English, 2 or 3 short sentences, 30 to 45 words. No exclamation marks, dashes, moral, invented facts, artist or real names. Respect religion and Palestine. Nudes: only line and colour.
Example, for a cat on a balcony: "Oranges, tiles, evening light, and the cat has turned its back on it all. When you live with a view you stop looking at it."
Picture: %s
Its caption: %s
Answer with the label only."""
BAD = re.compile(r"^(sure|here('s| is)|label|note:|i can't|i cannot|i'm sorry|sorry)|(this|the) (caricature|cartoon|image|label)\b|"
                 r"unsubscribe button|blank face|faceless|purple|as an ai\b|\bisrael|in a world (where|that)|\*\*|[\u4e00-\u9fff]", re.I)


def get(url, data=None, timeout=60):
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data else None,
                               headers={"Content-Type": "application/json", "User-Agent": "ab-caricature-notes"})
    with urllib.request.urlopen(r, timeout=timeout) as f:
        return f.read()


def load():
    """Every picture that opens full screen, newest first (read again as the site changes). "art": not a caricature."""
    fresh = f"?t={int(time.time())}"
    g = json.loads(get(RAW + "main/build/data/galleries.json" + fresh))
    cats = json.loads(get(RAW + "main/build/data/categories.json" + fresh))
    shut = lambda c: c.get("lock") and not c["lock"].get("open")      # behind a password
    keys = [(c["slug"], False) for c in cats["caricatures"] if not shut(c)]
    keys += [(c["slug"], True) for c in cats["arts"] if not shut(c)]
    keys += [("insp-" + c["slug"], True) for c in cats.get("inspirations", []) if not shut(c)]
    seen, items = set(), []
    for k, art in keys + [("arts", True)]:      # "arts", the old general list, last: only its pieces that are in no collection
        for it in g.get(k, {}).get("items", []):
            if it["src"] not in seen:
                seen.add(it["src"])
                items.append(dict(it, art=art))
    when = lambda it: (re.search(r"-(\d{8}-\d{6})", it["src"]) or [0, "0"])[1]
    return sorted((it for it in items if not it.get("note")), key=when, reverse=True)


def picture(src):
    im = Image.open(io.BytesIO(get(RAW + "main" + urllib.request.quote(src) if src.startswith("/") else src))).convert("RGB")
    im.thumbnail((1024, 1024))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def tidy(t):
    t = re.sub(r"^.*</think>", "", t or "", flags=re.S)
    t = re.sub(r"\s+", " ", t).strip().strip('"\u201c\u201d').strip()
    t = re.sub(r"\s*[\u2014\u2013]\s*", ", ", t)
    if len(t) > MAX:              # too long: stop at the last full sentence
        t = t[:MAX]
        t = t[:max(t.rfind(". "), t.rfind("? "), t.rfind("! ")) + 1]
    return t if 80 <= len(t) <= MAX and t[-1] in ".?!\u2026" and not BAD.search(t) else None


def reading(t):
    t = " ".join(re.sub(r"^.*</think>|[*#]", "", t or "", flags=re.S).split())
    return t if len(t) >= 60 else None


IDS, FREE = [], {}


def ask(wanted, content, check):
    """First good answer among the AIs of the list. Several rounds, because the free service is often busy."""
    if not IDS:
        IDS.extend(m["id"] for m in json.loads(get(OVH + "/models"))["data"] if not re.search(NEVER, m["id"], re.I))
    ais = []
    for w in wanted:
        ais += [x for x in IDS if re.search(w, x, re.I) and x not in ais]
    for _ in range(8):
        for ai in ais:
            if FREE.get(ai, 0) > time.time():
                continue
            FREE[ai] = time.time() + 35
            body = {"model": ai, "messages": [{"role": "user", "content": content}], "max_tokens": 4000, "temperature": 0.7}
            if re.search(r"gpt-oss|qwen3\.|deepseek|nemotron", ai, re.I):
                body["reasoning_effort"] = "low"
            try:
                raw = json.loads(get(OVH + "/chat/completions", body, 120))["choices"][0]["message"].get("content")
                good = check(raw)
                print("  ", "ok" if good else "no", ai, "|", (good or str(raw))[:500].replace("\n", " "))
                if good:
                    return good
            except urllib.error.HTTPError as e:
                print("  ", ai, e.code, e.read()[:140])
                FREE[ai] = time.time() + (150 if e.code == 429 else 1800)
            except Exception as e:
                print("  ", ai, repr(e)[:140])
                FREE[ai] = time.time() + 300
        if time.time() - START > BUDGET:
            break
        time.sleep(60)
    return None


def publish(notes):
    d = "/tmp/caricature-notes"
    subprocess.run(["rm", "-rf", d], check=True)
    os.makedirs(d)
    with open(d + "/notes.json", "w", encoding="utf8") as f:
        json.dump(notes, f, ensure_ascii=False, indent=0)
    tok = os.environ.get("GITHUB_TOKEN")
    if not tok:
        return
    sh = lambda *a: subprocess.run(["git", *a], cwd=d, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sh("init", "-q", "-b", BRANCH)
    sh("config", "user.name", "caricature-notes-bot")
    sh("config", "user.email", "actions@github.com")
    sh("add", "notes.json")
    sh("commit", "-qm", "Caricature notes")
    sh("push", "-qf", f"https://x-access-token:{tok}@github.com/{REPO}.git", BRANCH)


def label(it):
    """The note of one picture, or None."""
    seen = ask(SEERS, [{"type": "text", "text": SEE_ART if it["art"] else SEE}, {"type": "image_url", "image_url": {"url": picture(it["src"])}}], reading)
    if not seen:
        return None
    write = WRITE_ART if it["art"] else WRITE
    cap = " ".join((it.get("caption") or "none").split())[:80]
    return ask(WRITERS, write % (seen[:990 - len(write) - len(cap)], cap), tidy)      # 1000 characters at most per request


def main():
    if os.environ.get("TRY"):     # Actions > Run workflow > a picture's path: shows the note it would get, saves nothing
        print("NOTE:", label({"src": os.environ["TRY"], "art": not os.environ.get("CARICATURE")}))
        return
    try:
        notes = json.loads(get(RAW + BRANCH + f"/notes.json?t={int(time.time())}"))
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise                 # never start again from nothing because of a bad connection
        notes = {}
    before, tried = dict(notes), set()
    while time.time() - START < BUDGET:
        items = load()
        live = {it["src"] for it in items}
        notes = {k: v for k, v in notes.items() if k in live}
        todo = [it for it in items if it["src"] not in notes and it["src"] not in tried]
        print(len(todo), "to write,", len(notes), "written")
        if todo:
            it = todo[0]
            tried.add(it["src"])
            print(it["src"])
            try:
                note = label(it)
            except Exception as e:
                print("   picture:", repr(e)[:140])
                continue
            if note:
                notes[it["src"]] = note
        if notes != before:
            publish(notes)
            before = dict(notes)
        if not todo:
            break
    print("Done in", round(time.time() - START), "s")


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
