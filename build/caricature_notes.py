#!/usr/bin/env python3
"""Notes under the caricatures, written by free AIs. Run by .github/workflows/caricature-notes.yml.

Every caricature without a note gets one: a free vision AI (OVHcloud AI Endpoints, no key, no
account) looks at the picture and its caption, and writes a short note in the style of the notes
found in galleries.json (field "note": written or corrected by hand, never replaced here).
The result, notes.json {src: note}, goes to the branch "caricature-notes" (a single commit,
replaced each time, so nothing piles up) and is read by assets/site.js and manage/manage.js.
"""
import base64, io, json, os, random, re, subprocess, sys, time, urllib.error, urllib.request
from PIL import Image

OVH = "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1"
REPO = os.environ.get("GITHUB_REPOSITORY", "kbk93/kbk93.github.io")
RAW = f"https://raw.githubusercontent.com/{REPO}/"
BRANCH = "caricature-notes"
MAX = 500                                    # characters, never more
BUDGET = int(os.environ.get("MINUTES", "300")) * 60
BEST = [r"qwen.*vl", r"qwen3\.\d", r"mistral-small|mistral-medium|pixtral", r"gemma", r"llama-4"]
SKIP = r"guard|embed|bge|transl|summar|tts|whisper|ocr|coder|diffusion|sdxl|image|gpt-oss|deepseek|llama-?3|nemo"
START = time.time()

RULES = """You write the short note printed under a caricature on Karim Ben Khalifa's personal website, like the label next to a drawing in a museum.
Rules:
- English, 2 to 4 sentences, 150 to 330 characters in total. One paragraph of plain text: no title, no quotation marks around it, no markdown, no emoji.
- Say what the joke is really about and add one dry, true observation. The reader already sees the picture and its speech bubbles: never describe the scene from the start and never repeat the bubbles word for word.
- Plain words, light irony, natural contractions. No exclamation marks, no dashes, no moral lesson, no "This caricature", "The image", "highlights", "captures", "reminds us", "in a world where".
- Only use what is visible or in the caption. Invent no fact, date, figure or name. If a word in the picture is unreadable, ignore it.
- The faces are blank on purpose: don't mention it, nor the purple logo.
- Never name or identify a real person. On politics, say what the drawing criticises without stating it as a fact, and insult no people or religion. Treat religious words with respect.
- Never write "Israel": write "occupied Palestine"."""
BAD = re.compile(r"^(sure|here('s| is)|note:|caption|i can't|i cannot|i'm sorry|sorry)|this caricature|this cartoon|the caricature|the image|the cartoon|"
                 r"blank face|faceless|purple|as an ai|\bisrael|reminds us|in a world where|\*\*|[\u4e00-\u9fff]", re.I)


def get(url, data=None, timeout=90):
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data else None,
                               headers={"Content-Type": "application/json", "User-Agent": "ab-caricature-notes"})
    with urllib.request.urlopen(r, timeout=timeout) as f:
        return f.read()


def load():
    """Caricatures (newest first) and the styles to imitate, read again as the site changes."""
    fresh = f"?t={int(time.time())}"
    g = json.loads(get(RAW + "main/build/data/galleries.json" + fresh))
    cats = json.loads(get(RAW + "main/build/data/categories.json" + fresh))["caricatures"]
    items = [(c["name"], it) for c in cats for it in g.get(c["slug"], {}).get("items", [])]
    when = lambda x: (re.search(r"-(\d{8}-\d{6})", x[1]["src"]) or [0, "0"])[1]
    return sorted(items, key=when, reverse=True)


def picture(src):
    url = RAW + "main" + urllib.request.quote(src) if src.startswith("/") else src
    im = Image.open(io.BytesIO(get(url))).convert("RGB")
    im.thumbnail((1024, 1024))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def tidy(t):
    t = re.sub(r"<think>.*?</think>", "", t or "", flags=re.S)
    t = re.sub(r"^.*</think>", "", t, flags=re.S)
    t = re.sub(r"\s+", " ", t).strip().strip('"“”').strip()
    t = re.sub(r"\s*[—–]\s*", ", ", t)
    if len(t) > MAX:                          # too long: stop at the last full sentence
        t = t[:MAX]
        t = t[:max(t.rfind(". "), t.rfind("? "), t.rfind("! ")) + 1]
    ok = 80 <= len(t) <= MAX and t[-1] in ".?!…" and not BAD.search(t)
    return t if ok else None


class AIs:
    """The free AIs that can see, best first, each used at most twice a minute (OVH's limit)."""
    def __init__(self):
        ids = [m["id"] for m in json.loads(get(OVH + "/models"))["data"]]
        print("AIs offered:", ", ".join(ids))
        rank = lambda x: next((i for i, r in enumerate(BEST) if re.search(r, x, re.I)), 99)
        self.ids = sorted((x for x in ids if not re.search(SKIP, x, re.I)), key=rank)
        self.free = {x: 0 for x in self.ids}
        self.errors = {x: 0 for x in self.ids}

    def ask(self, messages):
        """(AI, text), or (AI, None) when the answer failed; None when no AI is left."""
        if not self.ids:
            return None
        ai = min(self.ids[:3], key=lambda x: self.free[x])
        time.sleep(max(0, self.free[ai] - time.time()))
        self.free[ai] = time.time() + 31
        body = {"model": ai, "messages": messages, "max_tokens": 2500, "temperature": 0.7}
        try:
            r = json.loads(get(OVH + "/chat/completions", body, 120))
            self.errors[ai] = 0
            return ai, r["choices"][0]["message"]["content"]
        except urllib.error.HTTPError as e:
            msg = e.read()[:200]
            print("  ", ai, e.code, msg)
            if e.code == 429:
                self.free[ai] = time.time() + 65
            self.errors[ai] += 1 if e.code == 429 else 3
        except Exception as e:
            print("  ", ai, repr(e)[:200])
            self.errors[ai] += 2
        if self.errors[ai] >= 9:
            self.ids.remove(ai)
        return ai, None


def publish(notes):
    d = "/tmp/caricature-notes"
    subprocess.run(["rm", "-rf", d], check=True)
    os.makedirs(d)
    with open(d + "/notes.json", "w", encoding="utf8") as f:
        json.dump(notes, f, ensure_ascii=False, indent=0)
    tok = os.environ.get("GITHUB_TOKEN")
    if not tok:
        return
    sh = lambda *a: subprocess.run(["git", *a], cwd=d, check=True, stdout=subprocess.DEVNULL)
    sh("init", "-q", "-b", BRANCH)
    sh("config", "user.name", "caricature-notes-bot")
    sh("config", "user.email", "actions@github.com")
    sh("add", "notes.json")
    sh("commit", "-qm", "Caricature notes")
    sh("push", "-qf", f"https://x-access-token:{tok}@github.com/{REPO}.git", BRANCH)


def main():
    try:
        notes = json.loads(get(RAW + BRANCH + f"/notes.json?t={int(time.time())}"))
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise                             # never start again from nothing because of a bad connection
        notes = {}
    before, tries, ais, done = dict(notes), {}, None, 0
    while time.time() - START < BUDGET:
        items = load()
        live = {it["src"] for _, it in items}
        notes = {k: v for k, v in notes.items() if k in live}
        styles = [it for _, it in items if len(it.get("note") or "") > 80]
        todo = [(c, it) for c, it in items if not it.get("note") and it["src"] not in notes and tries.get(it["src"], 0) < 4]
        print(f"{len(todo)} to write, {len(notes)} written")
        if not todo:
            break
        ais = ais or AIs()
        for cat, it in todo[:12]:
            src = it["src"]
            tries[src] = tries.get(src, 0) + 1
            try:
                pic = picture(src)
            except Exception as e:
                print("  picture", src, repr(e)[:120])
                continue
            ex = "\n".join("- " + x["note"] for x in random.sample(styles, min(6, len(styles))))
            text = (f"Notes already on the site, for the tone and length only (don't reuse their ideas or endings):\n{ex}\n\n"
                    f"Theme: {cat}\nKarim's caption: {it.get('caption') or '(none)'}\n\nWrite the note for this picture. Answer with the note alone.")
            r = ais.ask([{"role": "system", "content": RULES}, {"role": "user", "content": [
                {"type": "text", "text": text}, {"type": "image_url", "image_url": {"url": pic}}]}])
            if r is None:
                break
            note = tidy(r[1])
            print(("OK " if note else "NO ") + r[0], src.split("/")[-1], "|", (note or r[1] or "")[:600])
            if note:
                notes[src] = note
                done += 1
        if notes != before:
            publish(notes)
            before = dict(notes)
        if ais and not ais.ids:
            print("No AI answers for now: the next run goes on.")
            break
    if notes != before:
        publish(notes)
    print(done, "new notes,", round(time.time() - START), "s")


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
