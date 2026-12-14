"""Lisicafé feed: reads the public Telegram channel t.me/s/lisicafe and writes feed.json
(the playable videos, newest first). Run by .github/workflows/lisicafe-feed.yml every
30 minutes; the file goes to the separate branch "lisicafe-feed" (one commit, replaced
each time), so the site itself and its history are not touched.
Usage: python3 build/lisicafe_feed.py OUT_DIR
"""
import json, re, sys, time, urllib.request
from bs4 import BeautifulSoup

CHANNEL = "lisicafe"
PAGES = 6  # newest pages of the channel (about 20 posts each)
UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36"}


def get(url):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:
            print("retry", url, e)
            time.sleep(3)
    return ""


def parse(html):
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for m in soup.select(".tgme_widget_message[data-post]"):
        post = m["data-post"]
        try:
            pid = int(post.split("/")[1])
        except Exception:
            continue
        t = m.select_one(".tgme_widget_message_text")
        caption = t.get_text(" ", strip=True) if t else ""
        tm = m.select_one(".tgme_widget_message_date time")
        date = tm.get("datetime", "") if tm else ""
        for k, p in enumerate(m.select(".tgme_widget_message_video_player")):
            v = p.select_one("video")
            src = v.get("src") if v else ""
            if not src:
                continue  # too heavy to be played outside Telegram
            thumb = ""
            th = p.select_one(".tgme_widget_message_video_thumb")
            if th:
                mm = re.search(r"url\(['\"]?([^'\")]+)", th.get("style", ""))
                if mm:
                    thumb = mm.group(1)
            ratio = 0
            w = p.select_one(".tgme_widget_message_video_wrap")
            if w:
                pm = re.search(r"padding-top:\s*([\d.]+)%", w.get("style", ""))
                if pm:
                    ratio = float(pm.group(1)) / 100
            d = p.select_one(".message_video_duration")
            out.append({
                "id": pid, "k": k, "post": post, "src": src, "thumb": thumb, "ratio": ratio,
                "duration": d.get_text(strip=True) if d else "", "caption": caption, "date": date,
                "link": "https://t.me/" + post,
            })
    more = soup.select_one("[data-before]")
    before = int(more["data-before"]) if more and more["data-before"].isdigit() else 0
    return out, before


def main(outdir):
    items, seen, before, url = [], set(), 0, f"https://t.me/s/{CHANNEL}"
    for _ in range(PAGES):
        html = get(url)
        if "tgme_widget_message" not in html:
            break
        got, b = parse(html)
        for v in got:
            key = (v["id"], v["k"])
            if key not in seen:
                seen.add(key)
                items.append(v)
        if b <= 1 or (before and b >= before):
            before = 0
            break
        before = b
        url = f"https://t.me/s/{CHANNEL}?before={b}"
    if not items:
        print("no video found, feed left as it was")
        sys.exit(1)
    items.sort(key=lambda v: (-v["id"], v["k"]))
    feed = {"updated": int(time.time()), "before": before or None, "items": items}
    with open(f"{outdir}/feed.json", "w", encoding="utf-8") as f:
        json.dump(feed, f, ensure_ascii=False)
    print(len(items), "videos")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
