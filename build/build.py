#!/usr/bin/env python3
"""Generates the whole static site from build/data/.

Run from the repo root:  python3 build/build.py
To add images: use the private page /admin/ on the live site (it uploads
the image and updates galleries.json and the gallery pages in one commit),
or add entries at the TOP of the matching list in build/data/galleries.json
(newest first; for "arts" just after the first item, which is the hero image),
then rebuild.
"""
import json, os, re, html, datetime, hashlib

e = html.escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "build", "data")
# Version tag on the stylesheet link: when style.css changes, phones load the new one
TEACH_V = hashlib.md5(open(os.path.join(ROOT, "assets", "teaching.js"), "rb").read()).hexdigest()[:8]
TALK_V = hashlib.md5(open(os.path.join(ROOT, "assets", "talk.js"), "rb").read()).hexdigest()[:8]
SHOP_V = hashlib.md5(open(os.path.join(ROOT, "assets", "shopping.js"), "rb").read()).hexdigest()[:8]
CAFE_V = hashlib.md5(open(os.path.join(ROOT, "assets", "cafe.js"), "rb").read()).hexdigest()[:8]
LISI_V = hashlib.md5(open(os.path.join(ROOT, "assets", "lisicafe.js"), "rb").read()).hexdigest()[:8]
ARENA_V = hashlib.md5(open(os.path.join(ROOT, "assets", "arena.js"), "rb").read()).hexdigest()[:8]
CHOICE_V = hashlib.md5(open(os.path.join(ROOT, "assets", "choice.js"), "rb").read()).hexdigest()[:8]
PLAY_V = hashlib.md5(open(os.path.join(ROOT, "assets", "play.js"), "rb").read()).hexdigest()[:8]
QS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "quran-story.js"), "rb").read()).hexdigest()[:8]
AI_V = hashlib.md5(open(os.path.join(ROOT, "assets", "free-ai.js"), "rb").read()).hexdigest()[:8]
PROG_V = hashlib.md5(open(os.path.join(ROOT, "assets", "progress.js"), "rb").read()).hexdigest()[:8]
LIT_V = hashlib.md5(open(os.path.join(ROOT, "assets", "lit-story.js"), "rb").read()).hexdigest()[:8]
INTRO_V = hashlib.md5(open(os.path.join(ROOT, "assets", "intro.js"), "rb").read()).hexdigest()[:8]
INTRO_MORE_V = hashlib.md5(open(os.path.join(ROOT, "assets", "intro-more.js"), "rb").read()).hexdigest()[:8]
LATEST_V = hashlib.md5(open(os.path.join(ROOT, "assets", "latest.js"), "rb").read()).hexdigest()[:8]
RB_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("read-bar.js", "read-bar.css")}
TAFSIR_V = hashlib.md5(open(os.path.join(ROOT, "assets", "tafsir.js"), "rb").read()).hexdigest()[:8]
JS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "site.js"), "rb").read()).hexdigest()[:8]
I18N_V = hashlib.md5(open(os.path.join(ROOT, "assets", "i18n.js"), "rb").read()).hexdigest()[:8]
CLOCKS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "clocks.js"), "rb").read()).hexdigest()[:8]
WATCH_V = hashlib.md5(open(os.path.join(ROOT, "assets", "watch.js"), "rb").read()).hexdigest()[:8]
SCENES_V = hashlib.md5(open(os.path.join(ROOT, "assets", "scenes.js"), "rb").read()).hexdigest()[:8]
BT_JS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "backthen.js"), "rb").read()).hexdigest()[:8]
BT_CSS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "backthen.css"), "rb").read()).hexdigest()[:8]
DK_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("decades.js", "decades.css")}
PSY_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("psychology.js", "psychology-data.js", "psychology.css")}
TM_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("timemap.js", "timemap-data.js", "timemap.css")}
PR_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("press-review.js", "press-review.css")}
MZ_V = {f: hashlib.md5(open(os.path.join(ROOT, "assets", f), "rb").read()).hexdigest()[:8] for f in ("museum.js", "museum.css")}
VISITOR_V = hashlib.md5(open(os.path.join(ROOT, "assets", "visitor.js"), "rb").read()).hexdigest()[:8]
ONLINE_V = hashlib.md5(open(os.path.join(ROOT, "assets", "online.js"), "rb").read()).hexdigest()[:8]
STATS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "stats.js"), "rb").read()).hexdigest()[:8]
CSS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "style.css"), "rb").read()).hexdigest()[:8]

SITE = "Ben Khalifa's"
TAGLINE = "Art, writing and web"
# Logo: the big one for shared links (full address needed), the small one for the header and the tab
LOGO = "https://benkhalifa.tn/assets/logo.jpg"
LOGO_S = "/assets/logo-128.jpg"

# Contact e-mail addresses. They never appear in clear in the pages:
# each part is reversed and base64-encoded, and site.js rebuilds the
# address only when a visitor taps the button (bots that read the HTML
# get nothing usable).
# Stored already encoded (user, domain): this file is public on GitHub too.
CONTACT = {"karim": ("bWlyYWs=", "bnQuYWZpbGFoa25lYg=="),
           "mehdi": ("NjFhZmlsYWhrbmViaWRoZW0=", "bW9jLmxpYW1n")}

# All categories (caricature themes, Arts collections, Inspirations, article
# categories) and the free pages live in build/data/categories.json: /admin/ adds
# new ones there, with their pages, without running this script. Names are kept
# as plain text in the file and escaped here once, so they are ready for HTML.
CATS = json.load(open(os.path.join(DATA, "categories.json"), encoding="utf-8"))
_x = lambda t: html.escape(t, quote=False)

# Each theme card on the Caricatures page shows the theme's latest caricature
# (first item of its gallery); /admin/ swaps it on every new upload.
THEMES = [(c["slug"], e(c["name"])) for c in CATS["caricatures"]]
THEME_INTROS = {c["slug"]: _x(c["intro"]) for c in CATS["caricatures"]}
# "lock": {"open": true} (Daft) = no password, page open to all, only discreet: not in the
# ticker, the stats or search engines (its images do show in the home strip). Otherwise,
# private themes: "lock": {"salt": …, "hash": …} in categories.json (salted PBKDF2
# hash of the password Karim sets in /manage/, Publier › Images › « Page privée »).
# Their page is hidden behind assets/catlock.js, kept out of search engines, the
# ticker and the home strip, and their card shows a padlock instead of the image.
THEME_LOCKS = {c["slug"]: c["lock"] for c in CATS["caricatures"] if isinstance(c.get("lock"), dict)}

# Collections inside Arts: slug, name, CSS class of the empty cover.
ARTS_COLLECTIONS = [(c["slug"], e(c["name"]), c.get("cls", "")) for c in CATS["arts"]]
ARTS_INTROS = {c["slug"]: _x(c["intro"]) for c in CATS["arts"]}
ARTS_HOWTO = "AI-generated from Karim's ideas, newest first. Tap any image to open it full screen, then swipe or use the arrows to browse."

# Inspirations (inside Arts): images Karim found online, NOT made by him.
# Each category has its page /arts/inspirations/<slug>/ and its gallery
# "insp-<slug>" in galleries.json (the prefix keeps them apart from the
# caricature themes Misc, Social and IT). /admin/ uses the same list.
INSPIRATIONS = [(c["slug"], e(c["name"])) for c in CATS["inspirations"]]
INSP_INTROS = {c["slug"]: _x(c["intro"]) for c in CATS["inspirations"]}
INSP_CREDIT = ("These images were not made by Karim: he found them online and keeps them here as inspiration. "
               "All rights belong to their authors. If one of them is yours and you want it credited or removed, "
               '<a href="/contact/">write to Karim</a>.')
INSP_HOWTO = "Newest first. Tap any image to open it full screen, then swipe or use the arrows to browse."

POLITICS = {
    "intro": ["Caricatures · Politics", "Caricatures about politics and current events."],
    "items": [{
        "src": "/uploads/2026/11/" + "protesting-the-french-exception.jpg",
        "alt": 'Caricature: riot police charge protesters under a banner reading "Protesting the French exception" while two international observers watch through binoculars',
        "title": "Protesting the French exception",
        "caption": "They say “democracy we are..” .. really ?",
    }],
}

# Articles: "blog" goes to /articles/, "deen" to the page و الحمد لله (/alhamdulillah/).
# Same list (posts.json, newest first), told apart by "section". /admin/ writes
# the same markup as below, so keep the two in step when changing it.
DEEN_NAME = "و الحمد لله"
DEEN_FRAME = "/uploads/deen/frame.jpg"
SECTIONS = {
    "blog": {"path": "articles", "label": "Articles", "default_image": ""},
    "deen": {"path": "alhamdulillah", "label": f'<span lang="ar">{DEEN_NAME}</span>', "default_image": DEEN_FRAME},
}
# و الحمد لله is a hub (always in Arabic) with one card per sub-page. Its articles
# keep their address /alhamdulillah/<slug>/ but are listed on /alhamdulillah/maqalat/.
# Each name and caption: (en, fr, ar). Arabic is the page's own language.
DEEN_SUBS = [
    ("maqalat", ("Articles", "Articles", "مقالات"),
     ("Thoughts and reminders about our deen, written for myself first.",
      "Réflexions et rappels sur notre dîn, écrits d'abord pour moi-même.",
      "خواطر وتذكيرات في ديننا، أكتبها أوّلًا لنفسي.")),
    ("tafsir", ("Quran tafsir", "Tafsir du Coran", "تفسير القرآن"),
     ("Choose a surah, then tap an aya to read its tafsir.",
      "Choisissez une sourate, puis touchez une aya pour lire son tafsir.",
      "اختر سورة، ثم اضغط على آية لتقرأ تفسيرها.")),
    ("quran-story", ("Quran as story", "Le Coran en récits", "القرآن حكاية"),
     ("Each surah read like a book: every aya explained, one after another, as one story.",
      "Chaque sourate se lit comme un livre : chaque verset expliqué, l’un après l’autre, comme une seule histoire.",
      "كل سورة تُقرأ ككتاب: كل آية مشروحة، واحدة تلو الأخرى، كحكاية واحدة.")),
    ("duas", ("Duas", "Dou‘a", "دعاء"),
     ("Authentic duas by theme, each with its source: Quran, every day, every need.",
      "Des dou‘a authentiques par thème, chacune avec sa source : Coran, tous les jours, chaque besoin.",
      "أدعية صحيحة مرتّبة حسب الموضوع، ومع كل دعاء مصدره: من القرآن، ولكل يوم، ولكل حاجة.")),
]
DEEN_SUB = {s: (n, c) for s, n, c in DEEN_SUBS}


def tr_ar(t, dir_=True):
    return tr(*t, default="ar", dir_=dir_)
# Blog categories: slug, name, short caption shown on the card and the category page.
# Each blog post has a "category" in posts.json (misc if missing).
BLOG_CATS = [(c["slug"], e(c["name"]), _x(c["caption"])) for c in CATS["articles"]]
BLOG_CAT = {s: (n, c) for s, n, c in BLOG_CATS}
# Video themes: same fields. Each video has a "category" in videos.json; without a known
# one it goes to the last theme of the list (Misc). Same rule as vidCat() in manage/manage.js.
VIDEO_CATS = [(c["slug"], e(c["name"]), _x(c["caption"])) for c in CATS["videos"]]


def video_cat(v):
    slugs = [s for s, _, _ in VIDEO_CATS]
    return v["category"] if v.get("category") in slugs else slugs[-1]


# News: one card per domain, each opening its own page with live headlines.
# Feeds are read by assets/news.js in the visitor's browser (nothing stored here).
# Per feed: name, home page, feed URL, language of the headlines, and "gn" for
# Google News feeds (their titles end with " - Source", which news.js removes).
NEWS = [
    ("politics", "Politics", "World news and politics, from three newsrooms.", [
        {"name": "Al Mayadeen", "site": "https://www.almayadeen.net", "lang": "ar", "gn": True,
         "url": "https://news.google.com/rss/search?q=site:almayadeen.net&hl=ar&gl=LB&ceid=LB:ar"},
        {"name": "Al Jazeera", "site": "https://www.aljazeera.com", "lang": "en",
         "url": "https://www.aljazeera.com/xml/rss/all.xml"},
        {"name": "BBC News", "site": "https://www.bbc.com/news/world", "lang": "en",
         "url": "https://feeds.bbci.co.uk/news/world/rss.xml"},
    ]),
    ("tech", "Tech", "Computers, phones, AI, start-ups and the web.", [
        {"name": "TechCrunch", "site": "https://techcrunch.com", "lang": "en",
         "url": "https://techcrunch.com/feed/"},
        {"name": "The Verge", "site": "https://www.theverge.com", "lang": "en",
         "url": "https://www.theverge.com/rss/index.xml"},
        {"name": "Ars Technica", "site": "https://arstechnica.com", "lang": "en",
         "url": "https://feeds.arstechnica.com/arstechnica/index"},
    ]),
    ("misc", "Misc", "Space, history and odd places around the world.", [
        {"name": "NASA", "site": "https://www.nasa.gov/news/", "lang": "en",
         "url": "https://www.nasa.gov/news-release/feed/"},
        {"name": "Smithsonian Magazine", "site": "https://www.smithsonianmag.com", "lang": "en",
         "url": "https://www.smithsonianmag.com/rss/latest_articles/"},
        {"name": "Atlas Obscura", "site": "https://www.atlasobscura.com", "lang": "en",
         "url": "https://www.atlasobscura.com/feeds/latest"},
    ]),
]
# Back then, in Fun: systems offered (key in assets/backthen.js, name, year) and its sentence
BT_SYSTEMS = [("95", "Windows 95", 1995), ("98", "Windows 98", 1998), ("xp", "Windows XP", 2001), ("vista", "Windows Vista", 2007),
              ("81", "Windows 8.1", 2013), ("10", "Windows 10", 2015), ("lin", "Linux", 2010), ("ios", "iOS 6", 2012),
              ("ios27", "iOS 27", 2026), ("ipad", "iPadOS 27", 2026)]
BT_LEAD = ("The whole site inside another system, from Windows 95 to today's iPhone and iPad. Pick one and it starts.",
           "Le site entier dans un autre système, de Windows 95 aux iPhone et iPad d’aujourd’hui. Choisis-en un et il démarre.",
           "الموقع كله داخل نظام آخر، من ويندوز 95 إلى آيفون وآيباد اليوم. اختر نظامًا فيبدأ التشغيل.")

# Decades, in Fun (assets/decades.js, decades.css): the whole site redesigned as in another decade
DK_NAME = ("Decades", "Décennies", "عقود")
DK_LEAD = ("The whole site, redesigned as in the 1920s, the 1960s or the 1990s. Pick a decade.",
           "Le site entier, redessiné comme dans les années 1920, 1960 ou 1990. Choisis une décennie.",
           "الموقع كله بتصميم العشرينيات أو الستينيات أو التسعينيات. اختر عقدًا.")

# Time map, in Read (assets/timemap.js, timemap-data.js, timemap.css)
TM_LEAD = ("Pick a year or an era, touch a place, and read who lived there and what became of them.",
           "Choisis une année ou une époque, touche un lieu, et lis qui y vivait et ce qu’ils sont devenus.",
           "اختر سنة أو عصرًا، والمس مكانًا، واقرأ من عاش فيه وما آل إليه أمره.")

# Your psychology, in Learn (assets/psychology.js, psychology-data.js, psychology.css)
PSY_NAME = ("Your psychology", "Ta psychologie", "نفسيتك")
PSY_LEAD = ("Eight questionnaires, ten questions each, one for every side of your personality. Your portrait draws itself as you go.",
            "Huit questionnaires de dix questions, un pour chaque côté de ta personnalité. Ton portrait se dessine au fur et à mesure.",
            "ثمانية استبيانات من عشرة أسئلة، واحد لكل جانب من شخصيتك. وصورتك ترتسم شيئًا فشيئًا.")

# Press review, in Read (assets/press-review.js, press-review.css)
PR_NAME = ("Press review", "Revue de presse", "جولة الصحافة")
PR_LEAD = ("The news of the day in pictures, straight from the press.",
           "Les nouvelles du jour en images, directement depuis la presse.",
           "أخبار اليوم بالصور، مباشرة من الصحافة.")

# Clocks on the Random banner: label, IANA time zone
CLOCKS = [("Tunis", "Africa/Tunis")]
_RJS = open(os.path.join(ROOT, "assets", "random.js"), encoding="utf-8").read()
# Number of Wikipedia articles listed in ARTICLES in assets/random.js
ARTICLES_COUNT = len(re.findall(r"""(?:'[^']*'|"[^"]*")(?=\s*[,\]])""", _RJS.split("var ARTICLES = {")[1].split("};")[0]))
NEWS_WAIT = {"ar": "جارٍ تحميل الأخبار…", "en": "Loading headlines…"}
# "by" in posts.json: "ai" (written with another AI) or "me" (by Karim himself); none: as below.
# Same rule as BYS in manage/manage.js.
BYLINE_BY = {"ai": "AI · Ideator: Karim Ben Khalifa", "me": "Karim Ben Khalifa"}
BYLINE = {"blog": "Claude · Ideator: Karim Ben Khalifa", "deen": "Karim Ben Khalifa"}
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]



def tr(en, fr, ar, default="en", dir_=False):
    """Text written by hand in the three languages. assets/site.js shows the one
    picked with EN / FR / عربي at once, and the translator (assets/i18n.js) leaves it alone.
    Returns the attributes plus the default text: f'<span{tr(...)}</span>'."""
    d = ' data-t-dir="1"' if dir_ else ""
    txt = {"en": en, "fr": fr, "ar": ar}[default]
    return (f' translate="no" data-t-en="{e(en)}" data-t-fr="{e(fr)}" data-t-ar="{e(ar)}"{d}'
            f' lang="{default}">{e(txt)}')

# One picture per main page of the menu. The same picture opens the page
# (page_head) and illustrates its card on the home page (card_cover).
# Files: assets/covers/<key>.webp (page) and <key>-card.webp (16:9 card crop).
# key: (focus point for cropping, what the picture shows)
AI_ALT = "AI-generated image from an idea by Karim Ben Khalifa: "
COVERS = {
    "home": ("50% 45%", "a framed print on a white wall, green and sand curves like hills, beside the leaves of a plant"),
    "arts": ("50% 42%", "a painted panel on a white wall, made of green, teal and mustard geometric shapes"),
    "caricatures": ("50% 50%", "playful black outlines of faces and eyes over red, orange and yellow shapes"),
    "videos": ("50% 50%", "red and mint green waves crossed by thin white lines, like movement"),
    "articles": ("50% 42%", "a grid of yellow, grey and blue watercolour squares, like pages laid side by side"),
    "news": ("50% 40%", "a dense layout of green, cream and ochre rectangles, like a newspaper page"),
    "random": ("50% 50%", "hand-cut stripes of orange, green, red, yellow and blue, side by side"),
    "play": ("50% 50%", "a yellow and black Art Deco pattern of circles and grids, like a game board"),
    "shopping": ("50% 72%", "pink, red, mustard and green blocks with a dark green circle, like shop shelves"),
    "deen": ("50% 50%", "an Andalusian courtyard with horseshoe arches, slender columns and flowering gardens"),
    "web-design": ("50% 50%", "green, cream and orange bars and planes assembled like a building under construction"),
    "about": ("50% 55%", "a hand-drawn portrait in brown and grey lines on a yellow background"),
    "contact": ("50% 50%", "two navy blue curved shapes reaching for each other on a coral background"),
}


def cover_img(key, card=False):
    focus, what = COVERS[key]
    if card:  # decorative here: the card title right below says where it leads
        return f'<img src="/assets/covers/{key}-card.webp?v=bw" alt="" width="800" height="450" loading="lazy">'
    return (f'<img src="/assets/covers/{key}.webp?v=bw" alt="{e(AI_ALT + what)}" '
            f'style="object-position:{focus}" fetchpriority="high">')


# The green watch of the home page, above the picture. Drawn here (no image file), its
# styles included, so that only the home page carries it; assets/watch.js sets the time.
def home_watch():
    def ring(n, r1, r2, skip, cls, big=0):
        return "".join(f'<line x1="220" y1="{220 - r1}" x2="220" y2="{220 - r2 - (4 if big and i % big == 0 else 0)}" '
                       f'transform="rotate({i * 360 / n:g} 220 220)" class="{cls}{" b" if big and i % big == 0 else ""}"/>'
                       for i in range(n) if not skip(i))
    # 12, 3, 6, 9: each digit is a 24 x 34 line drawing
    one, two = "M1 0H11V34", "M0 0H18Q24 0 24 6V11Q24 17 18 17H6Q0 17 0 23V34H24"
    three = "M0 0H18Q24 0 24 6V11Q24 17 18 17H7M18 17Q24 17 24 23V28Q24 34 18 34H0"
    six = "M22 0H6Q0 0 0 6V28Q0 34 6 34H18Q24 34 24 28V23Q24 17 18 17H0"
    digits = [(one, "translate(194 60)"), (two, "translate(218 60)"), (three, "translate(346 203)"),
              (six, "translate(208 346)"), (six, "translate(94 237) rotate(180)")]
    nums = "".join(f'<g transform="{t}"><path d="{d}" class="n1"/><path d="{d}" class="n2"/></g>' for d, t in digits)
    marks = "".join(f'<path d="M211 49H229L225.5 87H214.5Z" transform="rotate({i * 30} 220 220)" class="mk"/>'
                    for i in range(12) if i % 3)
    minutes = ring(60, 178, 173, lambda i: i % 5 == 0, "t0")
    inner = ring(60, 104, 98, lambda i: 23 <= i <= 37, "t1", 5)
    date = "".join(f'<line x1="220" y1="257" x2="220" y2="{261 if i % 3 else 264}" transform="rotate({i * 30} 220 293)" class="t2"/>' for i in range(12))
    hand = lambda c, d: f'<svg class="kw-hand {c}" viewBox="0 0 440 440" aria-hidden="true">{d}</svg>'
    return f"""<div class="kw notranslate" id="kw" translate="no" role="img" aria-label="Watch: your local time">
<style>
.home-side {{ min-width: 0; align-self: start; margin-top: -34px; }}
.kw {{ position: relative; width: clamp(216px, 64vw, 264px); aspect-ratio: 1; margin: 0 auto 8px; border-radius: 50%; }}
.kw::before {{ content: ""; position: absolute; inset: 6%; border-radius: 50%; box-shadow: 0 20px 36px -12px rgba(6,50,27,.5), 0 0 34px rgba(24,168,92,.22); }}
.kw svg {{ position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }}
.kw .t0 {{ stroke: #b9f7cf; stroke-width: 1.6; opacity: .5; }}
.kw .t1 {{ stroke: #b9f7cf; stroke-width: 1.4; opacity: .55; }}
.kw .t1.b {{ stroke: #e6ffef; stroke-width: 3.4; opacity: 1; }}
.kw .t2 {{ stroke: #b9f7cf; stroke-width: 1.5; opacity: .8; }}
.kw .mk {{ fill: #a6f7c4; stroke: #effff5; stroke-width: 2.4; stroke-linejoin: round; }}
.kw .n1, .kw .n2 {{ fill: none; stroke-linejoin: round; }}
.kw .n1 {{ stroke: #effff5; stroke-width: 10; }}
.kw .n2 {{ stroke: #a6f7c4; stroke-width: 5.5; }}
.kw text {{ fill: #effff5; text-anchor: middle; font-family: var(--sans); font-weight: 600; }}
.kw .kw-day {{ font-size: 21px; letter-spacing: 4px; }}
.kw .kw-day.ar {{ font-family: "Amiri", serif; font-size: 27px; letter-spacing: 0; }}
.kw .kw-num {{ font-size: 17px; }}
.kw-hand {{ opacity: 0; transition: opacity .5s ease; will-change: transform; transform-origin: 50% 50%; }}
.kw.on .kw-hand {{ opacity: 1; }}
.home-sep {{ display: flex; align-items: center; justify-content: center; height: 68px; }}
.home-sep::before {{ content: ""; width: 112px; height: 5px; border-radius: 99px; background: linear-gradient(90deg, var(--green-dark), var(--green) 45%, #8fcfa8); }}
.home-sep.phone {{ display: none; }}
.kw + script + .home-sep {{ margin-top: -8px; }}
.home-sep + .latest {{ margin-top: 0; }}
.page-head > div > h1:has(+ .home-sep) {{ margin-bottom: 0; }}
@media (max-width: 640px) {{
  .home-side {{ margin-top: -24px; }}
  .page-head {{ gap: 0; }}
  .home-sep.phone {{ display: flex; }}
}}
</style>
<svg viewBox="0 0 440 440" aria-hidden="true"><defs>
<linearGradient id="kwCase" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fbfaf6"/><stop offset=".35" stop-color="#c9c6bd"/><stop offset=".6" stop-color="#efede6"/><stop offset="1" stop-color="#8f8c83"/></linearGradient>
<linearGradient id="kwCrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f8c83"/><stop offset=".4" stop-color="#f4f2ec"/><stop offset="1" stop-color="#7f7c74"/></linearGradient>
<radialGradient id="kwDial" cx=".5" cy=".46" r=".56"><stop offset="0" stop-color="#16b765"/><stop offset=".55" stop-color="#0b8d4b"/><stop offset="1" stop-color="#034a25"/></radialGradient>
<linearGradient id="kwDisc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#04522a"/><stop offset=".5" stop-color="#0c9450"/><stop offset="1" stop-color="#04522a"/></linearGradient>
<radialGradient id="kwSub" cx=".5" cy=".4" r=".65"><stop offset="0" stop-color="#0b7a42"/><stop offset="1" stop-color="#023a1c"/></radialGradient>
</defs>
<rect x="416" y="198" width="20" height="44" rx="6" fill="url(#kwCrown)"/><path d="M420 206H434M420 213H435M420 220H435M420 227H435M420 234H434" stroke="#6f6c65" stroke-width="1.4"/>
<circle cx="220" cy="220" r="203" fill="url(#kwCase)"/><circle cx="220" cy="220" r="202" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
<circle cx="220" cy="220" r="191" fill="#07150d"/><circle cx="220" cy="220" r="182" fill="url(#kwDial)"/>
{minutes}{marks}{nums}
<circle cx="220" cy="220" r="93" fill="url(#kwDisc)" stroke="#b9f7cf" stroke-opacity=".45" stroke-width="1.4"/>{inner}
<text class="kw-day" x="220" y="168"></text>
<circle cx="220" cy="293" r="40" fill="url(#kwSub)" stroke="#7fe3a6" stroke-opacity=".75" stroke-width="1.8"/>{date}
<text class="kw-num" x="220" y="320"></text>
<g class="kw-small"><path d="M217.4 293L219 264H221L222.6 293Z" fill="#a6f7c4"/></g><circle cx="220" cy="293" r="4.5" fill="#034a25" stroke="#effff5" stroke-width="2.2"/>
</svg>
{hand("kw-h", '<path d="M216 220V196H224V220Z" fill="#effff5"/><path d="M212 198L211 134L220 117L229 134L228 198Z" fill="#a6f7c4" stroke="#effff5" stroke-width="3.4" stroke-linejoin="round"/>')}
{hand("kw-m", '<path d="M216.5 220V196H223.5V220Z" fill="#effff5"/><path d="M214 198L212.5 72L220 55L227.5 72L226 198Z" fill="#a6f7c4" stroke="#effff5" stroke-width="3" stroke-linejoin="round"/><circle cx="220" cy="220" r="13" fill="#0b8d4b" stroke="#effff5" stroke-width="4"/>')}
{hand("kw-s", '<path d="M218.6 220L219.3 46H220.7L221.4 220Z" fill="#fff" stroke="#fff"/><path d="M217 220H223V256H217Z" fill="#fff"/><circle cx="220" cy="220" r="7" fill="#fff"/><circle cx="220" cy="220" r="3" fill="#0b8d4b"/>')}
</div><script src="/assets/watch.js?v={WATCH_V}" defer></script>
"""


# The short green bars between the blocks of the home page (styles in home_watch). The
# second one is for phones only: on wide screens the text sits beside the picture.
HOME_SEP = '<div class="home-sep" aria-hidden="true"></div>'
HOME_SEP_PHONE = '<div class="home-sep phone" aria-hidden="true"></div>'


# Only Home keeps its picture; the other main pages and their home cards have none.
def page_head(key, inner):
    return page_head_open(key) + f'{inner}</div></header>'


def page_head_open(key):
    if key != "home":
        return '<header class="page-head no-cover"><div>'
    # Picture beside the title on wide screens, above it on phones.
    return f'<header class="page-head"><div class="home-side">{home_watch()}{HOME_SEP}<figure class="page-cover">{cover_img(key)}</figure><script src="/assets/scenes.js?v={SCENES_V}" defer></script>{HOME_SEP_PHONE}</div><div>'


def card_cover(key, href):
    if key != "home":
        return ""
    return f'<a class="card-cover" href="{href}" tabindex="-1" aria-hidden="true">{cover_img(key, True)}</a>'


# The site is grouped into 6 themes. Each theme (except و الحمد لله, which has
# its own hub) gets a page with one card per section; the sections keep their
# own addresses. Home and the menu show only the themes.
# slug: (name (en, fr, ar), sections, active keys that light up this theme)
HUBS = {
    "arts": (("Arts", "Arts", "فنون"), ["artworks", "museum", "caricatures", "videos", "inspirations"],
             ("arts", "caricatures", "videos")),
    "read": (("Read", "Lire", "اقرأ"), ["articles", "literature", "news", "press-review"], ("read", "blog", "news", "literature")),
    "learn": (("Learn", "Apprendre", "تعلّم"), ["time-map", "your-psychology", "teaching"], ("learn", "teaching")),
    "fun": (("Fun", "Détente", "ترفيه"), ["random", "play", "lisicafe", "with-them", "back-then", "decades"], ("fun", "random", "play", "lisicafe", "with-them")),
    "services": (("Services", "Services", "خدمات"), ["talk-now", "shopping", "web-design", "stats"],
                 ("services", "talk-now", "shopping", "web-design", "stats")),
}


def hub_of(active):
    key = active.split("/")[0]
    for slug, (_, _, keys) in HUBS.items():
        if key in keys:
            return slug
    return key


def nav(active):
    # Menu: the themes only. A section or sub-page highlights its theme.
    active = hub_of(active)
    links = "".join(
        f'<li><a href="/{s}/"{cur(active, s)}><span{tr(*name)}</span></a></li>\n'
        for s, (name, _, _) in HUBS.items()
    )
    return f"""<nav class="nav" aria-label="Main">
<ul>
<li><a href="/"{cur(active, "home")}><span{tr("Home", "Accueil", "الرئيسية")}</span></a></li>
{links}<li><a href="/alhamdulillah/"{cur(active, "deen")} lang="ar" translate="no">{DEEN_NAME}</a></li>
</ul>
</nav>"""


def crumb(active):
    # Small "← Theme" link at the top of each section page, back to its theme.
    s = hub_of(active)
    if s not in HUBS or s == active:
        return ""
    return f'<div class="wrap crumb"><a href="/{s}/"><span{tr(*("← " + n for n in HUBS[s][0]))}</span></a></div>\n'


def cur(active, key):
    return ' aria-current="page"' if active == key else ""


def page_html(path, title, body, active="", description="", back=False):
    head = LOCK_HEAD if path.startswith("arts/inspirations") else ""
    parts = path.split("/")
    if len(parts) == 2 and parts[0] == "caricatures" and parts[1] in THEME_LOCKS:
        head = cat_lock_head(parts[1])
    return render(title, (crumb(active) if back else "") + body, active, description, head)


# Changes made from /manage/ (the studio), kept as data so this script keeps them:
#  - texts.json: texts changed by hand, { "*": [[old, new], …] for every page,
#    "<path>/index.html": [[old, new], …] for one page }, applied to the finished HTML;
#  - site.json: order of the themes, sections moved to another theme or taken off
#    the site: { "order": [themes], "hubs": {theme: [sections]}, "removed": [sections] };
#  - assets/custom.css: the design (colours, fonts, extra CSS), loaded after style.css.
def _opt_json(name, default):
    f = os.path.join(DATA, name)
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else default


TEXTS = _opt_json("texts.json", {})
SITE_CFG = _opt_json("site.json", {})
_CUSTOM = os.path.join(ROOT, "assets", "custom.css")
CUSTOM_V = hashlib.md5(open(_CUSTOM, "rb").read()).hexdigest()[:8] if os.path.exists(_CUSTOM) and os.path.getsize(_CUSTOM) else ""
GONE_PREFIX, GONE_EXACT = [], []   # pages taken off the site (site.json "removed", empty themes)


def gone(path):
    return path in GONE_EXACT or any(path == g or path.startswith(g + "/") for g in GONE_PREFIX)


def retext(doc, key):
    for old, new in TEXTS.get(key, []):
        if old:
            doc = doc.replace(old, new)
    return doc


def write(path, doc):
    if gone(path):
        return
    key = "404.html" if path == "404tmp" else (path + "/index.html").lstrip("/")
    out = os.path.join(ROOT, path, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(retext(doc, key))


def page(path, title, body, active="", description="", back=False):
    write(path, page_html(path, title, body, active, description, back))


# Inspirations: open to all, but kept out of search engines (images found online).
LOCK_HEAD = '<meta name="robots" content="noindex, nofollow">\n'


DUAS_V = hashlib.md5(open(os.path.join(ROOT, "assets", "duas.js"), "rb").read()).hexdigest()[:8]
CATLOCK_V = hashlib.md5(open(os.path.join(ROOT, "assets", "catlock.js"), "rb").read()).hexdigest()[:8]


def cat_lock_head(slug):
    lk = THEME_LOCKS[slug]
    if lk.get("open"):   # no password, only discreet
        return '<meta name="robots" content="noindex, nofollow">\n'
    name = next((c["name"] for c in CATS["caricatures"] if c["slug"] == slug), slug)
    salt = re.sub(r"[^0-9a-f]", "", str(lk.get("salt", "")))
    hsh = re.sub(r"[^0-9a-f]", "", str(lk.get("hash", "")))
    return ('<meta name="robots" content="noindex, nofollow">\n'
            f'<script src="/assets/catlock.js?v={CATLOCK_V}" data-cat="{e(slug)}" data-name="{e(name)}" '
            f'data-salt="{salt}" data-hash="{hsh}"></script>\n')


def render(title, body, active="", description="", head=""):
    full_title = f"{title} – {SITE}" if title else f"{SITE} – {TAGLINE}"
    desc = description or "Karim Ben Khalifa's arts, caricatures and articles."
    year = datetime.date.today().year
    # Home only: the 4-second opening (assets/intro.js), a layer drawn on top of the page
    intro = f'<script src="/assets/intro.js?v={INTRO_V}" data-more="{INTRO_MORE_V}"></script>\n' if active == "home" else ""
    custom = f'<link rel="stylesheet" href="/assets/custom.css?v={CUSTOM_V}">\n' if CUSTOM_V else ""
    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(full_title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(full_title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{LOGO}">
<link rel="icon" href="{LOGO_S}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Amiri+Quran&family=Inter:wght@400;500;600&family=Labrada:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v={CSS_V}">
<script src="/assets/progress.js?v={PROG_V}" defer></script>
{custom}{head}</head>
<body>
{intro}<header class="site-header">
<div class="wrap header-inner">
<a class="brand" href="/"><i class="logo-fx"><img src="{LOGO_S}" alt="" width="42" height="42"></i><span>{SITE}</span></a>
<button class="menu-toggle" aria-label="Menu" aria-expanded="false"><span></span></button>
{nav(active)}
</div>
</header>
<main>
{body}
</main>
<footer class="site-footer">
<div class="wrap">
<span{tr(f"© {year} Karim Ben Khalifa · All images on this site are generated by AI, from ideas by Karim Ben Khalifa, except those in Inspirations, found online.", f"© {year} Karim Ben Khalifa · Toutes les images de ce site sont générées par IA, à partir d'idées de Karim Ben Khalifa, sauf celles d'Inspirations, trouvées en ligne.", f"© {year} كريم بن خليفة · كل الصور في هذا الموقع مولّدة بالذكاء الاصطناعي، انطلاقًا من أفكار كريم بن خليفة، ما عدا صور قسم «إلهام» المأخوذة من الإنترنت.", dir_=True)}</span>
<span><a href="/about/"><span{tr("About", "À propos", "نبذة")}</span></a> · <a href="/contact/"><span{tr("Contact", "Contact", "اتصل")}</span></a> · <a href="https://kbkarchitecture.com" target="_blank" rel="noopener" translate="no">KBK Architecture ↗</a></span>
</div>
</footer>
<script src="/assets/i18n.js?v={I18N_V}" defer></script>
<script src="/assets/site.js?v={JS_V}" defer></script>
<script src="/assets/online.js?v={ONLINE_V}" defer></script>
</body>
</html>
"""
    return retext(doc, "*")


def thumb(src):
    # Images added from /admin/ live in the repo, with a ready-made square thumbnail
    if src.startswith("/uploads/"):
        return src.rsplit(".", 1)[0] + "-thumb.jpg"
    return src + "?w=480&h=480&crop=1"


def big(src):
    if src.startswith("/uploads/"):
        return src
    return src + "?w=1600"


def grid(items):
    cells = []
    for it in items:
        cap = it.get("caption") or ""
        alt = it.get("alt") or it.get("title") or "AI-generated image, idea by Karim Ben Khalifa"
        # Note set by hand; the others are read on the branch caricature-notes by assets/site.js
        note = f' data-note="{e(it["note"])}"' if it.get("note") else ""
        cells.append(
            f'<a href="{e(big(it["src"]))}" data-caption="{e(cap)}"{note}>'
            f'<img src="{e(thumb(it["src"]))}" alt="{e(alt)}" loading="lazy" width="240" height="240"></a>'
        )
    return '<div class="grid">' + "".join(cells) + "</div>"


def img_date(src):
    """When an image was posted, from its file name (-YYYYMMDD-HHMMSS), or the month for old WordPress ones."""
    m = re.search(r"-(\d{8})-(\d{6})", src)
    if m:
        return m.group(1) + m.group(2)
    m = re.search(r"/(20\d\d)/(\d\d)/", src)
    return m.group(1) + m.group(2) + "00000000" if m else ""


def post_date(p):
    """When an article or a video was posted. "at" (exact time) is written by /manage/; before that,
    the time comes from the name of the article's image when it is from the same day."""
    day = p["date"].replace("-", "")
    m = re.search(r"-(\d{8})-(\d{6}|\d{4})(?!\d)", p.get("image") or "")
    for t in (p.get("at") or "", m.group(1) + m.group(2).ljust(6, "0") if m else ""):
        if t.startswith(day):
            return t
    return day + "000000"


MORE_ORDER = {}  # filled in by main()


def by_latest(rows, key):
    """Categories on their parent page: the one with the latest post first, empty ones last.
    Ties keep the order of categories.json. Same rule as sortHub() in manage/manage.js."""
    return sorted(rows, key=key, reverse=True)  # reverse keeps ties in their original order


def more_themes(skip, btns=None):
    if btns is None:
        btns = "".join(
            f'<a class="btn outline" href="/caricatures/{s}/">{n}</a>' for s, n in MORE_ORDER.get("car", THEMES) if s != skip
        )
    return f'<div class="more"><p class="eyebrow">More caricatures</p><div class="btns">{btns}</div></div>'


def video_card(v):
    """One video card. /admin/ builds the same markup in JavaScript (videoCard)."""
    vid, title = e(v["id"]), e(v["title"])
    url = f"https://www.youtube.com/shorts/{vid}" if v.get("short") else f"https://www.youtube.com/watch?v={vid}"
    kind = "Short" if v.get("short") else "Video"
    return (f'<div class="video{" short" if v.get("short") else ""}">'
            f'<button type="button" class="vplay" data-id="{vid}" aria-label="Play: {title}">'
            f'<img src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true"></span></button>'
            f'<h3 dir="auto"><a class="card-title" href="{url}" target="_blank" rel="noopener">{title}</a></h3>'
            f'<small>{kind} · {fdate(v["date"])}</small></div>')


def fdate(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{MONTHS[d.month - 1]} {d.day}, {d.year}"


def post_thumb(p):
    src = p.get("image") or SECTIONS[p.get("section", "blog")]["default_image"]
    if not src:
        return ""
    return thumb(src) if src.startswith("/uploads/") else src + "?w=400&h=400&crop=1"


def list_item(p):
    sec = SECTIONS[p.get("section", "blog")]
    url = f'/{sec["path"]}/{p["slug"]}/'
    t = post_thumb(p)
    imgtag = f'<a href="{url}"><img src="{e(t)}" alt="" loading="lazy"></a>' if t else ""
    exc = f'<p dir="auto">{e(p["excerpt"])}</p>' if p.get("excerpt") else ""
    return (f'<div class="post-item{"" if t else " noimg"}">{imgtag}<div>'
            f'<h2 dir="auto"><a href="{url}">{e(p["title"])}</a></h2>'
            f'<span class="date">{fdate(p["date"])}</span>{exc}</div></div>')


def article(section, title, date, body, desc, cat="misc", catname=None, by=None):
    """Full page of one article. Called with @@…@@ placeholders, it also gives
    /admin/ its template (build/data/shell.json)."""
    sec = SECTIONS[section]
    band = '<div class="deen-band" aria-hidden="true"></div>\n' if section == "deen" else ""
    if section == "blog":
        catname = catname or BLOG_CAT[cat][0]
        eyebrow = f'<a href="/articles/">Articles</a> · <a href="/articles/{cat}/">{catname}</a>'
        back = f'<a class="btn outline" href="/articles/{cat}/">← More {catname}</a> <a class="btn outline" href="/articles/">All categories</a>'
    else:
        mq = DEEN_SUB["maqalat"][0]
        eyebrow = (f'<a href="/{sec["path"]}/" lang="ar" translate="no">{DEEN_NAME}</a> · '
                   f'<a href="/{sec["path"]}/maqalat/"><span{tr_ar(mq, False)}</span></a>')
        back = f'<a class="btn outline" href="/{sec["path"]}/maqalat/"><span{tr("← All articles", "← Tous les articles", "← كل المقالات", "ar")}</span></a>'
    return render(title, f"""<div class="wrap narrow{" deen" if section == "deen" else ""}">
{band}<article>
<p class="eyebrow">{eyebrow}</p>
<h1 dir="auto">{e(title)}</h1>
<span class="date">{date} · {BYLINE_BY.get(by) or BYLINE[section]}</span>
{body}
</article>
<div class="more">{back}</div>
</div>""", section, desc)


def main():
    g = json.load(open(os.path.join(DATA, "galleries.json"), encoding="utf-8"))
    g.setdefault("politics", POLITICS)
    posts = json.load(open(os.path.join(DATA, "posts.json"), encoding="utf-8"))

    # Section cards, shared by the theme pages: slug: (href, title, text, button)
    videos = json.load(open(os.path.join(DATA, "videos.json"), encoding="utf-8"))
    n_pieces = sum(len(g.get(s, {}).get("items", [])) for s, _, _ in ARTS_COLLECTIONS)
    n_car = sum(len(g.get(s, {}).get("items", [])) for s, _ in THEMES)
    n_insp = sum(len(g.get("insp-" + s, {}).get("items", [])) for s, _ in INSPIRATIONS)
    lit = json.load(open(os.path.join(DATA, "literature.json"), encoding="utf-8"))
    n_books = sum(len(sh["books"]) for sh in lit["shelves"])
    n_posts = sum(1 for p in posts if p.get("section", "blog") == "blog")
    SEC = {
        "artworks": ("/arts/artworks/", "Artworks", f"{len(ARTS_COLLECTIONS)} collections of AI-generated pieces from Karim's ideas: Palestine, Orient, patterns, cubism and more. {n_pieces} pieces so far.", "See the collections"),
        "museum": ("/arts/museum/", "Museum", "Karim's artworks framed and hung in the rooms of a museum, one room per collection, and his caricatures as press clippings.", "Enter the museum"),
        "caricatures": ("/caricatures/", "Caricatures", f"{len(THEMES)} themes, from politics to IT and work, newest first. {n_car} caricatures so far.", "See the caricatures"),
        "videos": ("/videos/", "My videos", f"Karim's YouTube videos, made with AI. Watch them right here. {len(videos)} videos so far.", "Watch the videos"),
        "inspirations": ("/arts/inspirations/", "Inspirations", f"Not Karim's work: images found online that inspire him, in {len(INSPIRATIONS)} categories. {n_insp} images so far.", "See the inspirations"),
        "articles": ("/articles/", "Articles", f"Articles on society, history, IT, politics, money and Islam, written by AI from Karim's ideas. {n_posts} articles so far.", "Read the articles"),
        "literature": ("/literature/", "Literature", f"Great novels told as easy, detailed stories, part after part, with a read-aloud button. {n_books} books so far, Russian, Arabic, American, French, Spanish and Italian, sorted by country and writer.", "Open the library"),
        "time-map": ("/learn/time-map/", "Time map", "Civilisations and empires on one map, from 10,000 BC to 2010. Pick a year, touch a place, read its history.", "Open the map"),
        "your-psychology": ("/learn/your-psychology/", PSY_NAME[0], PSY_LEAD[0], "Start"),
        "news": ("/news/", "News", f"Live headlines on politics, tech and more, from {sum(len(f) for *_, f in NEWS)} news sites.", "Read the news"),
        "random": ("/random/", "Random", "A beautiful image or artwork, videos, a headline, an article, and something scary after dark. New picks every 5 minutes.", "Try your luck"),
        "play": ("/play/", "Play!", "Chess, tic-tac-toe, pool, penalties, UNO, Ludo or Your choice, against the computer, an AI, a friend, or other players online with your own account.", "Pick a game"),
        "lisicafe": ("/lisicafe/", "Lisicafé", "Short videos from Karim's Telegram channel, played right here: no app, no account. Swipe or use the arrows.", "Watch"),
        "with-them": ("/with-them/", "With them", "A café table with six regulars who have their own faces and tempers. Sit down and talk. They are fictional characters played by AI.", "Sit down"),
        "back-then": ("/fun/back-then/", "Back then", BT_LEAD[0], "Pick a system"),
        "decades": ("/fun/decades/", DK_NAME[0], DK_LEAD[0], "Pick a decade"),
        "press-review": ("/read/press-review/", "Press review", "The news of the day in pictures, straight from the press: tech, AI, financial rigour, Islam, world news, Palestine, graphic arts, architecture and 5 cartoons.", "Read the press"),
        "teaching": ("/teaching/", "Teaching", "Online lessons by video call with Karim, an architect: Revit, SketchUp, AutoCAD and Photoshop.", "Ask for lessons"),
        "talk-now": ("/talk-now/", "Talk now", "Chat for free with an AI about anything, no taboo: type, speak, or talk live, and hear the answers. A different AI each time.", "Start talking"),
        "shopping": ("/shopping/", "Shopping", "Search Tunisian online shops at once and see the best platform, with prices and links.", "Find a product"),
        "web-design": ("/web-design/", "Websites", "Websites built from scratch, for your project.", "Web design"),
        "stats": ("/stats/", "Stats", "The site in numbers, live: caricatures, arts and articles posted today, this month, this year and in all, views, most viewed pages and innovations.", "See the stats"),
    }

    # Cards whose texts are written by hand in the three languages: name, sentence, button
    SEC_TR = {
        "back-then": (("Back then",) * 3, BT_LEAD, ("Pick a system", "Choisir un système", "اختر نظامًا")),
        "your-psychology": (PSY_NAME, PSY_LEAD, ("Start", "Commencer", "ابدأ")),
        "decades": (DK_NAME, DK_LEAD, ("Pick a decade", "Choisir une décennie", "اختر عقدًا")),
    }

    # Free pages made from /admin/ (« Nouveau » · Page): a card in their theme, page /<theme>/<slug>/
    PAGE_BTN = "Open"
    for pg in CATS.get("pages", []):
        k = "page:" + pg["slug"]
        SEC[k] = (f'/{pg["hub"]}/{pg["slug"]}/', e(pg["title"]), _x(pg.get("summary", "")), PAGE_BTN)
        if k not in HUBS[pg["hub"]][1]:
            HUBS[pg["hub"]][1].append(k)

    # Structure chosen in /manage/ (site.json): order of the themes, sections moved
    # or taken off the site. Pages of a removed section are not written (and
    # /manage/ deletes them); a theme left with no section disappears too.
    SEC_PATHS = {k: [v[0].strip("/")] for k, v in SEC.items()}
    SEC_PATHS["artworks"] = ["arts/artworks"] + [f"arts/{c}" for c, _, _ in ARTS_COLLECTIONS]
    ALIASES = {"articles": ["blog"]}
    removed = [k for k in SITE_CFG.get("removed", []) if k in SEC]
    wanted = SITE_CFG.get("hubs", {})
    placed = {k for lst in wanted.values() for k in lst}
    for hub, (name, secs, keys) in list(HUBS.items()):
        mine = [k for k in wanted.get(hub, []) if k in SEC] + [k for k in secs if k not in placed]
        mine = [k for k in mine if k not in removed]
        keys = tuple(x for x in keys if not any(x == k or x in ALIASES.get(k, []) for k in secs if k not in mine))
        keys += tuple(x for k in mine if k not in secs for x in [k] + ALIASES.get(k, []))
        HUBS[hub] = (name, mine, keys)
    order = [h for h in SITE_CFG.get("order", []) if h in HUBS] + [h for h in HUBS if h not in SITE_CFG.get("order", [])]
    for h in order:
        HUBS[h] = HUBS.pop(h)
    for k in removed:
        GONE_PREFIX.extend(SEC_PATHS[k])
    # Snapshot for /manage/ (Site › Structure): themes, their sections, what was taken off
    with open(os.path.join(DATA, "structure.json"), "w", encoding="utf-8") as f:
        json.dump({"hubs": [{"slug": h, "name": list(HUBS[h][0]), "secs": HUBS[h][1]} for h in HUBS],
                   "removed": removed,
                   "titles": {k: html.unescape(v[1]) for k, v in SEC.items()},
                   "hrefs": {k: v[0] for k, v in SEC.items()}}, f, ensure_ascii=False, indent=1)
    for h in [h for h in HUBS if not HUBS[h][1]]:
        GONE_EXACT.append(h)
        del HUBS[h]

    def sec_card(k):
        href, t, txt, btn = SEC[k]
        p = f"<p>{txt}</p>"
        if k in SEC_TR:
            name, lead, b = SEC_TR[k]
            t, p, btn = f"<span{tr(*name)}</span>", f"<p{tr(*lead, dir_=True)}</p>", f"<span{tr(*b)}</span>"
        return (f'<div class="card"><h3><a class="card-title" href="{href}">{t}</a></h3>{p}\n'
                f'<div class="btns"><a class="btn" href="{href}">{btn}</a></div></div>')

    HUB_TEXT = {
        "arts": ("Karim's creations, all generated by AI from his ideas: artworks, caricatures and videos. Plus inspirations, images by others found online.", "Open Arts"),
        "read": ("Articles written by AI from Karim's ideas, great novels told as stories, and live headlines from around the world.", "Start reading"),
        "learn": ("The history of the world on one map, questionnaires to know yourself better, and online software lessons with Karim, an architect.", "Start learning"),
        "fun": ("A surprise every 5 minutes, games to play, the Lisicafé videos, a café table to chat at, and the whole site on an old computer or in another decade.", "Have fun"),
        "services": ("Free AI chat, a search across Tunisian online shops, websites built from scratch, and the site's live stats.", "See the services"),
    }

    # Order of the cards everywhere: the page with the latest post first; pages without posts
    # (games, tools, novels…) count from the day they were added (build/data/added.json).
    # Same rule as allDates() in manage/manage.js.
    dates = json.load(open(os.path.join(DATA, "added.json"), encoding="utf-8"))

    def last_of(keys):
        return max((img_date(it["src"]) for k in keys for it in g.get(k, {}).get("items", [])), default="")

    def last_day(rows):
        return max((post_date(p) for p in rows), default="")

    dates["/arts/artworks/"] = last_of([c[0] for c in ARTS_COLLECTIONS])
    dates["/caricatures/"] = last_of([c[0] for c in THEMES])
    dates["/arts/inspirations/"] = last_of(["insp-" + c[0] for c in INSPIRATIONS])
    dates["/videos/"] = last_day(videos)
    dates["/articles/"] = last_day(p for p in posts if p.get("section", "blog") == "blog")
    dates["/alhamdulillah/maqalat/"] = last_day(p for p in posts if p.get("section") == "deen")
    for pg in CATS.get("pages", []):
        dates[f'/{pg["hub"]}/{pg["slug"]}/'] = pg.get("added", "")

    def sec_date(k):
        return dates.get(SEC[k][0], "")

    def deen_date(row):
        return dates.get(f"/alhamdulillah/{row[0]}/", "")

    def hub_date(s):
        return max(map(deen_date, DEEN_SUBS)) if s == "alhamdulillah" else max(map(sec_date, HUBS[s][1]))

    # « More … » buttons: same order as the cards
    MORE_ORDER["car"] = by_latest(THEMES, lambda c: last_of([c[0]]))
    MORE_ORDER["insp"] = by_latest(INSPIRATIONS, lambda c: last_of(["insp-" + c[0]]))

    def hub_card(s):
        if s == "alhamdulillah":
            subs = " · ".join(n[2] for _, n, _ in by_latest(DEEN_SUBS, deen_date))
            return f"""<div class="card hub-card"><h3 lang="ar"><a class="card-title" href="/alhamdulillah/">{DEEN_NAME}</a></h3><p class="inside"><span lang="ar">{subs}</span></p><p>Writing about our deen, a tafsir of the Quran and the Quran told as a story, as a thank-you to Allah for His mercy.</p>
<div class="btns"><a class="btn" href="/alhamdulillah/">Open</a></div></div>"""
        name, secs, _ = HUBS[s]
        inside = " · ".join(SEC[k][1] for k in by_latest(secs, sec_date))
        return (f'<div class="card hub-card"><h3><a class="card-title" href="/{s}/"><span{tr(*name)}</span></a></h3>'
                f'<p class="inside">{inside}</p><p>{HUB_TEXT[s][0]}</p>\n'
                f'<div class="btns"><a class="btn" href="/{s}/">{HUB_TEXT[s][1]}</a></div></div>')

    # The strip of images (assets/latest.js): on the home page all the images of
    # the site, newest first; on a private theme's page (gallery=slug) that theme's caricatures only.
    def latest_block(gallery=""):
        attr = f' data-gallery="{e(gallery)}"' if gallery else ""
        label = "Caricatures" if gallery else "Latest images"
        return f"""<section id="latest" class="latest"{attr} aria-roledescription="carousel" aria-label="{label}">
<div class="latest-frame">
<div class="latest-stage"><span class="latest-wait"></span></div>
</div>
<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><filter id="kbk-green" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0.04 0.18 0.55 0.93"/><feFuncG type="table" tableValues="0.13 0.42 0.78 0.97"/><feFuncB type="table" tableValues="0.08 0.26 0.56 0.92"/></feComponentTransfer></filter></svg>
</section>
<script src="/assets/latest.js?v={LATEST_V}" defer></script>
"""
    LATEST_BLOCK = latest_block()

    # Home: one card per theme
    page("", "", f"""<div class="wrap">
{page_head("home", """<p class="eyebrow">Arts · Read · Learn · Fun · Services</p>
<h1>Karim's corner</h1>
""" + HOME_SEP + "\n" + LATEST_BLOCK + """<p class="lead">This is Karim Ben Khalifa's site: his arts, caricatures, videos and articles, plus a few games and tools. Pick a theme.</p>
""")}
<div class="cards hubs">
{"".join(hub_card(s) for s in by_latest([*HUBS, "alhamdulillah"], hub_date))}
</div>
</div>""", "home")

    # Theme pages: one card per section, the latest first (sec_date)
    for s, (name, secs, _) in HUBS.items():
        page(s, name[0], f"""<div class="wrap">
<header class="page-head no-cover"><div><p class="eyebrow">{len(secs)} sections</p>
<h1><span{tr(*name)}</span></h1>
<p class="lead">{HUB_TEXT[s][0]}</p></div></header>
<div class="cards">{"".join(sec_card(k) for k in by_latest(secs, sec_date))}</div>
</div>""", s, f"{name[0]}: {HUB_TEXT[s][0]}")

    # Arts (first item is the hero image)
    for slug, _, _ in ARTS_COLLECTIONS:
        g.setdefault(slug, {"intro": [], "items": []})

    def last_img(k):
        return max((img_date(it["src"]) for it in g[k]["items"]), default="")

    def arts_cover(s, n, cls):
        items = g[s]["items"]
        if not items:
            return f'<span class="cover-empty {cls}">{n}</span>'
        src = items[0]["src"]
        return f'<img src="{e(thumb(src) if src.startswith("/uploads/") else src + "?w=800")}" alt="{n}" loading="lazy">'

    def pieces_count(k):
        return "Coming soon" if k == 0 else f'{k} piece{"s" if k > 1 else ""}'

    collections = "".join(
        f'<a class="theme" href="/arts/{s}/">{arts_cover(s, n, cls)}'
        f'<h3>{n}</h3><small>{pieces_count(len(g[s]["items"]))}</small></a>'
        for s, n, cls in by_latest(ARTS_COLLECTIONS, lambda c: last_img(c[0]))
    )
    arts = g["arts"]["items"]
    hero = arts[0]  # the rest of g["arts"] is the old flat list, kept as an archive
    page("arts/artworks", "Artworks – Arts", f"""<div class="wrap">
{page_head("arts", f"""<p class="eyebrow">Artworks · {len(ARTS_COLLECTIONS)} collections</p>
<h1>Artworks</h1>
<p class="lead">AI-generated pieces from Karim's ideas, sorted into collections. Pick one to browse.</p>""")}
<div class="collections"><p class="eyebrow">Collections</p><div class="themes">{collections}</div></div>
</div>""", "arts/artworks", "AI-generated art from ideas by Karim Ben Khalifa.", back=True)

    # Museum and its press room: filled in the visitor's browser from categories.json and galleries.json
    mz_js = f'<script src="/assets/museum.js?v={MZ_V["museum.js"]}" defer></script>'
    mz_css = f'<link rel="stylesheet" href="/assets/museum.css?v={MZ_V["museum.css"]}">'
    mz_wait = f'<p class="mz-count"{tr("The doors are opening…", "Les portes s’ouvrent…", "تُفتح الأبواب…", dir_=True)}</p>'
    page("arts/museum", "Museum – Arts", f"""<div id="museum">
{mz_css}
<header class="mz-front">
<h1><span{tr("Museum", "Museum", "المتحف")}</span></h1>
<p{tr("Karim Ben Khalifa’s artworks, hung room by room. Walk along each wall and touch a picture to see it up close.", "Les œuvres de Karim Ben Khalifa, accrochées salle par salle. Longe chaque mur et touche un tableau pour le voir de près.", "أعمال كريم بن خليفة معلّقة قاعة بعد قاعة. سِر بمحاذاة كل جدار والمس لوحة لتراها عن قرب.", dir_=True)}</p>
{mz_wait}
<a class="mz-door" href="/arts/artworks/" aria-label="Latest piece"></a>
<div class="mz-steps" aria-hidden="true"></div>
</header>
<section class="mz-planbox" id="mz-plan-top"><div>
<h2><span{tr("Plan of the museum", "Plan du musée", "مخطط المتحف")}</span></h2>
<nav class="mz-plan" aria-label="Rooms"></nav>
</div></section>
<div class="mz-rooms"></div>
<section class="mz-exit">
<h2><span{tr("Press room", "Salle de presse", "قاعة الصحافة")}</span></h2>
<p{tr("The caricatures, cut out of the newspaper and kept with their articles.", "Les caricatures, découpées dans le journal et gardées avec leur article.", "رسوم الكاريكاتير مقصوصة من الجريدة ومحفوظة مع مقالاتها.", dir_=True)}</p>
<a class="btn" href="/arts/museum/press/"><span{tr("Read the clippings", "Lire les coupures", "اقرأ القصاصات")}</span></a>
</section>
<p class="mz-foot"{tr("All images are generated by AI. Ideator: Karim Ben Khalifa. Styles and themes are suggested by an AI when they are not written by hand.", "Toutes les images sont générées par IA. Idéateur : Karim Ben Khalifa. Les styles et les thèmes sont proposés par une IA quand ils ne sont pas écrits à la main.", "كل الصور مولّدة بالذكاء الاصطناعي. صاحب الفكرة: كريم بن خليفة. الأساليب والمواضيع يقترحها ذكاء اصطناعي ما لم تُكتب باليد.", dir_=True)}</p>
</div>
{mz_js}""", "arts/museum", "Karim Ben Khalifa's AI-generated artworks, framed and hung in the rooms of a museum.", back=True)
    page("arts/museum/press", "Press room – Museum", f"""<div class="wrap crumb"><a href="/arts/museum/"><span{tr("← Museum", "← Museum", "← المتحف")}</span></a></div>
<div id="museum" data-press>
<link href="https://fonts.googleapis.com/css2?family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,900;1,900&family=UnifrakturMaguntia&display=swap" rel="stylesheet">
{mz_css}
<header class="pr-mast">
<h1><span{tr("Karim’s Corner", "Le Coin de Karim", "ركن كريم")}</span></h1>
<div class="pr-line"><span{tr("Press room of the Museum", "Salle de presse du Museum", "قاعة الصحافة في المتحف")}</span>{mz_wait.replace("<p", "<span").replace("</p>", "</span>")}</div>
<p{tr("The caricatures, cut out of the newspaper and kept with their articles. Touch a clipping to see it in colour.", "Les caricatures, découpées dans le journal et gardées avec leur article. Touche une coupure pour la voir en couleur.", "رسوم الكاريكاتير مقصوصة من الجريدة ومحفوظة مع مقالاتها. المس قصاصة لتراها بالألوان.", dir_=True)}</p>
<nav class="pr-index" aria-label="Sections"></nav>
</header>
<div class="pr-room"><div class="pr-table"></div><div class="pr-end" aria-hidden="true"></div></div>
<p class="mz-foot"{tr("Caricatures generated by AI. Ideator: Karim Ben Khalifa. The short articles are written by AI. “Karim’s Corner” is an imaginary newspaper.", "Caricatures générées par IA. Idéateur : Karim Ben Khalifa. Les petits articles sont écrits par IA. « Le Coin de Karim » est un journal imaginaire.", "رسوم كاريكاتير مولّدة بالذكاء الاصطناعي. صاحب الفكرة: كريم بن خليفة. المقالات القصيرة كتبها ذكاء اصطناعي. «ركن كريم» جريدة خيالية.", dir_=True)}</p>
</div>
{mz_js}""", "arts/museum", "Karim Ben Khalifa's AI-generated caricatures, as press clippings.")

    def coll_page(s, n, cls, intro, items):
        count = f" · {len(items)} pieces" if len(items) > 1 else ""
        band = f'<div class="band {cls}" aria-hidden="true"></div>\n' if cls else ""
        return page_html(f"arts/{s}", f"{html.unescape(n)} – Arts", f"""<div class="wrap collection">
{band}<p class="eyebrow"><a href="/arts/artworks/">Artworks</a> · {n}{count}</p>
<h1>{n}</h1>
<p class="lead">{intro} {ARTS_HOWTO}</p>
{grid(items)}
<div class="more"><a class="btn outline" href="/arts/artworks/">← All collections</a></div>
</div>""", "arts/" + s, f"{html.unescape(n)}: AI-generated art from ideas by Karim Ben Khalifa.")

    for s, n, cls in ARTS_COLLECTIONS:
        write(f"arts/{s}", coll_page(s, n, cls, ARTS_INTROS[s], g[s]["items"]))

    # Caricatures hub
    for slug, _ in THEMES:
        g.setdefault(slug, {"intro": [], "items": []})
    def cover(s, n):
        if s in THEME_LOCKS and not THEME_LOCKS[s].get("open"):   # private: never show its pictures outside its page
            return f'<span class="cover-empty cover-lock">🔒 {n}</span>'
        items = g[s]["items"]
        src = items[0]["src"] if items and s not in THEME_LOCKS else None   # discreet theme: its name only
        if not src:
            return f'<span class="cover-empty">{n}</span>'
        return f'<img src="{e(thumb(src) if src.startswith("/uploads/") else src + "?w=800")}" alt="{n} caricatures" loading="lazy">'

    def howmany(k, s=""):
        if s in THEME_LOCKS and not THEME_LOCKS[s].get("open"):
            return "Private"
        return "Coming soon" if k == 0 else f'{k} caricature{"s" if k > 1 else ""}'

    cards = "".join(
        f'<a class="theme" href="/caricatures/{s}/">{cover(s, n)}'
        f'<h3>{n}</h3><small>{howmany(len(g[s]["items"]), s)}</small></a>'
        for s, n in by_latest(THEMES, lambda c: last_img(c[0]))
    )
    page("caricatures", "Caricatures", f"""<div class="wrap">
{page_head_open("caricatures")}<p class="eyebrow">Caricatures · {len(THEMES)} themes</p>
<h1>Caricatures</h1>
<p class="lead">Caricatures generated by AI from Karim Ben Khalifa's ideas, sorted by theme. Pick one to browse.</p></div></header>
<div class="themes">{cards}</div>
</div>""", "caricatures", "AI-generated caricatures from ideas by Karim Ben Khalifa, sorted by theme.", back=True)

    intros = THEME_INTROS
    def theme_page(s, n, intro, items, btns=None):
        count = f" · {len(items)} caricatures" if len(items) > 1 else ""
        return page_html(f"caricatures/{s}", f"{html.unescape(n)} caricatures", f"""<div class="wrap">
<p class="eyebrow">Caricatures · {n}{count}</p>
<h1>{n}</h1>
<p class="lead">{intro}</p>
{latest_block(s) if s in THEME_LOCKS else ""}{grid(items)}
{more_themes(s, btns)}
</div>""", "caricatures/" + s, f"{html.unescape(n)} AI-generated caricatures from ideas by Karim Ben Khalifa.")

    for s, n in THEMES:
        write(f"caricatures/{s}", theme_page(s, n, intros[s], g[s]["items"]))

    # Inspirations: images by others, found online (not AI, not Karim's)
    def insp_cover(s, n):
        items = g["insp-" + s]["items"]
        if not items:
            return f'<span class="cover-empty">{n}</span>'
        src = items[0]["src"]
        return f'<img src="{e(thumb(src) if src.startswith("/uploads/") else src + "?w=800")}" alt="{n} inspirations" loading="lazy">'

    def insp_count(k):
        return "Coming soon" if k == 0 else f'{k} image{"s" if k > 1 else ""}'

    for s, _ in INSPIRATIONS:
        g.setdefault("insp-" + s, {"intro": [], "items": []})
    insp_cards = "".join(
        f'<a class="theme" href="/arts/inspirations/{s}/">{insp_cover(s, n)}'
        f'<h3>{n}</h3><small>{insp_count(len(g["insp-" + s]["items"]))}</small></a>'
        for s, n in by_latest(INSPIRATIONS, lambda c: last_img("insp-" + c[0]))
    )
    page("arts/inspirations", "Inspirations – Arts", f"""<div class="wrap">
{page_head_open("arts")}<p class="eyebrow">Inspirations · {len(INSPIRATIONS)} categories</p>
<h1>Inspirations</h1>
<p class="lead">Images found online that inspire Karim, sorted by category. Pick one to browse.</p>
<p class="small">{INSP_CREDIT}</p></div></header>
<div class="themes">{insp_cards}</div>
</div>""", "arts/inspirations", "Images found online that inspire Karim Ben Khalifa, sorted by category.", back=True)

    def insp_page(s, n, intro, items, others=None):
        count = f" · {len(items)} images" if len(items) > 1 else ""
        if others is None:
            others = "".join(
                f'<a class="btn outline" href="/arts/inspirations/{o}/">{on}</a>' for o, on in MORE_ORDER["insp"] if o != s
            )
        return page_html(f"arts/inspirations/{s}", f"{html.unescape(n)} – Inspirations", f"""<div class="wrap">
<p class="eyebrow"><a href="/arts/inspirations/">Inspirations</a> · {n}{count}</p>
<h1>{n}</h1>
<p class="lead">{intro} {INSP_HOWTO}</p>
<p class="small">{INSP_CREDIT}</p>
{grid(items)}
<div class="more"><p class="eyebrow">More inspirations</p><div class="btns">{others}</div></div>
</div>""", "arts/inspirations/" + s, f"{html.unescape(n)}: images found online that inspire Karim Ben Khalifa.")

    for s, n in INSPIRATIONS:
        write(f"arts/inspirations/{s}", insp_page(s, n, INSP_INTROS[s], g["insp-" + s]["items"]))

    # Videos (YouTube): one card per theme, each opening its own page, newest first
    videos = json.load(open(os.path.join(DATA, "videos.json"), encoding="utf-8"))
    nv = len(videos)
    vcount = f" · {nv} videos" if nv > 1 else ""
    vids_in = {s: [v for v in videos if video_cat(v) == s] for s, _, _ in VIDEO_CATS}

    def vid_cover(s, n):
        if not vids_in[s]:
            return f'<span class="cover-empty">{n}</span>'
        v = vids_in[s][0]
        return (f'<span class="vcover{" short" if v.get("short") else ""}"><img src="https://i.ytimg.com/vi/{e(v["id"])}/hqdefault.jpg" '
                f'alt="{n} videos" loading="lazy"></span>')

    def vid_count(k):
        return "Coming soon" if k == 0 else f'{k} video{"s" if k > 1 else ""}'

    vid_cards = "".join(
        f'<a class="theme" href="/videos/{s}/">{vid_cover(s, n)}'
        f'<h3>{n}</h3><p class="caption">{c}</p><small>{vid_count(len(vids_in[s]))}</small></a>'
        for s, n, c in by_latest(VIDEO_CATS, lambda c: last_day(vids_in[c[0]]))
    )
    page("videos", "My videos", f"""<div class="wrap">
{page_head_open("videos")}<p class="eyebrow">My videos{vcount}</p>
<h1>My videos</h1>
<p class="lead">Karim's YouTube videos, generated by AI from his ideas, sorted by theme. Pick one to watch.</p></div></header>
<div class="themes">{vid_cards}</div>
</div>""", "videos", "YouTube videos generated by AI from ideas by Karim Ben Khalifa.", back=True)

    def vcat_page(s, n, c, vlist):
        k = len(vlist)
        count = f" · {k} videos" if k > 1 else ""
        return page_html(f"videos/{s}", f"{html.unescape(n)} – My videos", f"""<div class="wrap">
<p class="eyebrow"><a href="/videos/">My videos</a> · {n}{count}</p>
<h1>{n}</h1>
<p class="lead">{c} Tap a video to play it here, or its title to open it on YouTube.</p>
<div class="videos">{"".join(video_card(v) for v in vlist)}</div>
<div class="more"><a class="btn outline" href="/videos/">← All themes</a></div>
</div>""", "videos", f"{html.unescape(n)}: YouTube videos generated by AI from ideas by Karim Ben Khalifa.")

    for s, n, c in VIDEO_CATS:
        write(f"videos/{s}", vcat_page(s, n, c, vids_in[s]))

    # Articles (Blog and و الحمد لله)
    lists = {k: [] for k in SECTIONS}
    for p in posts:
        sec = p.setdefault("section", "blog")
        lists[sec].append(list_item(p))
        body = open(os.path.join(DATA, "posts", p["slug"] + ".html"), encoding="utf-8").read()
        write(f'{SECTIONS[sec]["path"]}/{p["slug"]}',
              article(sec, p["title"], fdate(p["date"]), body, p.get("excerpt") or p["title"], p.get("category", "misc"), by=p.get("by")))

    # Blog: one card per category, each opening its own page
    by_cat = {s: [p for p in posts if p["section"] == "blog" and p.get("category", "misc") == s] for s, _, _ in BLOG_CATS}

    def last_post(s):   # same day: the one higher in posts.json is the newer
        return max(((p["date"], -posts.index(p)) for p in by_cat[s]), default=("", 0))

    def articles_count(k):
        return "Coming soon" if k == 0 else f'{k} article{"s" if k > 1 else ""}'

    def cat_cover(s, n):
        imgs = [post_thumb(p) for p in by_cat[s] if post_thumb(p)]
        if not imgs:
            return f'<span class="cover-empty">{n}</span>'
        return f'<img src="{e(imgs[0])}" alt="{n} articles" loading="lazy">'

    cat_cards = "".join(
        f'<a class="theme" href="/articles/{s}/">{cat_cover(s, n)}'
        f'<h3>{n}</h3><p class="caption">{c}</p><small>{articles_count(len(by_cat[s]))}</small></a>'
        for s, n, c in by_latest(BLOG_CATS, lambda c: last_post(c[0]))
    )
    page("articles", "Articles", f"""<div class="wrap">
{page_head_open("articles")}<p class="eyebrow">Articles · {len(BLOG_CATS)} categories</p>
<h1>Articles</h1>
<p class="lead">Articles written by AI (Claude) from Karim's ideas, sorted by topic. Pick one to read.</p></div></header>
<div class="themes">{cat_cards}</div>
</div>""", "blog", "Articles written by AI from ideas by Karim Ben Khalifa, sorted by topic.", back=True)

    def bcat_page(s, n, c, plist):
        k = len(plist)
        count = f" · {k} articles" if k > 1 else ""
        empty = "" if k else '<p class="noposts">No articles here yet.</p>'
        return page_html(f"articles/{s}", f"{html.unescape(n)} – Articles", f"""<div class="wrap narrow">
<p class="eyebrow"><a href="/articles/">Articles</a> · {n}{count}</p>
<h1>{n}</h1>
<p class="lead">{c}</p>
{empty}<div class="post-list">{"".join(list_item(p) for p in plist)}</div>
<div class="more"><a class="btn outline" href="/articles/">← All categories</a></div>
</div>""", "blog", f"{html.unescape(n)}: articles written by AI from ideas by Karim Ben Khalifa.")

    for s, n, c in BLOG_CATS:
        write(f"articles/{s}", bcat_page(s, n, c, by_cat[s]))

    # و الحمد لله: hub in Arabic, one card per sub-page (مقالات, تفسير القرآن).
    # Fixed texts are written in EN / FR / AR (tr): they change at once with the
    # buttons; the articles themselves are translated by assets/i18n.js.
    def deen_frame(lead):
        return f"""<section class="deen-frame">
<div class="inner">
<p class="bismillah" lang="ar" dir="rtl" translate="no">بسم الله الرحمن الرحيم</p>
<h1 class="deen-title" lang="ar" dir="rtl" translate="no">{DEEN_NAME}</h1>
<p class="lead"{tr_ar(lead)}</p>
</div>
</section>"""

    duas = json.load(open(os.path.join(DATA, "duas.json"), encoding="utf-8"))

    def n_duas(p):
        return sum(len(g["duas"]) for g in p["groups"])

    def dua_small(k):
        return (f"{k} duas", f"{k} dou‘a", f"{k} أدعية" if 3 <= k % 100 <= 10 else f"{k} دعاءً")

    deen_count = {"maqalat": len(lists["deen"]), "tafsir": -1, "quran-story": -1, "duas": -2}

    def deen_small(k):
        if k == -2:
            return dua_small(sum(map(n_duas, duas)))
        if k == -1:
            return ("114 surahs", "114 sourates", "١١٤ سورة")
        if k == 0:
            return ("Coming soon, inshallah", "Bientôt, inshallah", "قريبًا إن شاء الله")
        ar = "مقال واحد" if k == 1 else "مقالان" if k == 2 else f"{k} مقالات" if k <= 10 else f"{k} مقالًا"
        return (f"{k} article{'s' if k > 1 else ''}", f"{k} article{'s' if k > 1 else ''}", ar)

    deen_cards = "".join(
        f'<a class="theme" href="/alhamdulillah/{s}/" dir="rtl" data-t-dir="1">'
        f'<span class="cover-empty deen-cover"{tr_ar(n, False)}</span>'
        f'<h3{tr_ar(n, False)}</h3><p class="caption"{tr_ar(c, False)}</p><small{tr_ar(deen_small(deen_count[s]), False)}</small></a>'
        for s, n, c in by_latest(DEEN_SUBS, deen_date)
    )
    page("alhamdulillah", DEEN_NAME, f"""<div class="wrap narrow deen" dir="rtl" data-t-dir="1">
{deen_frame(("A page for our deen, and a small thank-you to Allah for His mercy and for making us His servants. Alhamdulillah.",
             "Une page pour notre dîn, et un petit merci à Allah pour Sa miséricorde et pour avoir fait de nous Ses serviteurs. Alhamdulillah.",
             "صفحة لديننا، وشكر صغير لله على رحمته وعلى أن جعلنا من عباده. والحمد لله."))}
<p{tr_ar(("I write here about faith as I live it: what I read, what I learn, and the reminders I need first of all for myself. I'm not a scholar. What is right comes from Allah, and the mistakes are mine. Allah knows best.",
          "J'écris ici sur la foi telle que je la vis : ce que je lis, ce que j'apprends, et les rappels dont j'ai besoin, moi le premier. Je ne suis pas un savant. Ce qui est juste vient d'Allah, et les erreurs sont les miennes. Allah sait mieux.",
          "أكتب هنا عن الإيمان كما أعيشه: ما أقرأ، وما أتعلّم، والتذكيرات التي أحتاجها أنا قبل غيري. لست عالمًا، فما كان من صواب فمن الله، وما كان من خطأ فمنّي. والله أعلم."))}</p>
<div class="themes">{deen_cards}</div>
</div>""", "deen", "Writing about our deen by Karim Ben Khalifa, as a tribute to Allah's mercy.")

    def deen_sub_page(slug, inner, desc):
        n, c = DEEN_SUB[slug]
        page(f"alhamdulillah/{slug}", f"{n[2]} – {DEEN_NAME}", f"""<div class="wrap narrow deen" dir="rtl" data-t-dir="1">
<p class="eyebrow"><a href="/alhamdulillah/" lang="ar" translate="no">{DEEN_NAME}</a> · <span{tr_ar(n, False)}</span></p>
<h1{tr_ar(n, False)}</h1>
<p class="lead"{tr_ar(c, False)}</p>
{inner}
<div class="more"><a class="btn outline" href="/alhamdulillah/" translate="no"><span lang="ar">← {DEEN_NAME}</span></a></div>
</div>""", "deen", desc)

    k = deen_count["maqalat"]
    empty = "" if k else f'<p class="noposts"{tr_ar(("No articles yet.", "Pas encore d’articles.", "لا توجد مقالات بعد."))}</p>'
    deen_sub_page("maqalat", f'{empty}<div class="post-list">{"".join(lists["deen"])}</div>',
                  "Articles about our deen by Karim Ben Khalifa.")
    # Tafsir: everything is loaded by assets/tafsir.js in the visitor's browser
    # (Quran text and tafsirs from free public APIs, AI via assets/free-ai.js). Nothing stored.
    deen_sub_page("tafsir", f"""<div id="tafsir-app" class="tafsir"><p class="noposts"{tr_ar(("Loading…", "Chargement…", "جارٍ التحميل…"))}</p></div>
<p class="tf-credits"{tr_ar(("Quran text, meanings and tafsirs: alquran.cloud and quran.com. Loaded live, nothing is kept on this site.",
                              "Texte du Coran, sens et tafsirs : alquran.cloud et quran.com. Chargés en direct, rien n’est gardé sur ce site.",
                              "نص القرآن والمعاني والتفاسير من alquran.cloud وquran.com، تُحمَّل مباشرة ولا يُحفظ شيء في هذا الموقع."), False)}</p>
<script src="/assets/free-ai.js?v={AI_V}" defer></script>
<link rel="stylesheet" href="/assets/read-bar.css?v={RB_V['read-bar.css']}">
<script src="/assets/read-bar.js?v={RB_V['read-bar.js']}" defer></script>
<script src="/assets/tafsir.js?v={TAFSIR_V}" defer></script>""",
                  "Choose a surah and tap an aya to read its tafsir: al-Muyassar, al-Jalalayn, al-Qurtubi, Ibn Kathir and more.")

    # Quran as story: each surah read like a book, aya after aya, explained by an AI
    # (assets/free-ai.js) from al-Muyassar, in the visitor's browser (assets/quran-story.js).
    deen_sub_page("quran-story", f"""<div id="qs-app" class="quran-story"><p class="qs-muted"{tr_ar(("Loading…", "Chargement…", "جارٍ التحميل…"))}</p></div>
<p class="tf-credits"{tr_ar(("Quran text, surah list and Tafsir al-Muyassar: alquran.cloud. Explanations written live by free AIs, without account, and kept only in your browser; nothing is stored on this site.",
                              "Texte du Coran, liste des sourates et tafsir al-Muyassar : alquran.cloud. Explications écrites en direct par des IA gratuites, sans compte, et gardées seulement dans votre navigateur ; rien n’est stocké sur ce site.",
                              "نص القرآن وقائمة السور وتفسير الميسّر من alquran.cloud. الشروح يكتبها ذكاء اصطناعي مجاني بلا حساب وتُحفظ في متصفحك فقط، ولا يُخزَّن شيء في هذا الموقع."), False)}</p>
<script src="/assets/free-ai.js?v={AI_V}" defer></script>
<link rel="stylesheet" href="/assets/read-bar.css?v={RB_V['read-bar.css']}">
<script src="/assets/read-bar.js?v={RB_V['read-bar.js']}" defer></script>
<script src="/assets/quran-story.js?v={QS_V}" defer></script>""",
                  "Each surah of the Quran read like a book: every aya explained in order, as one story, from Tafsir al-Muyassar.")

    # دعاء: a hub with one card per theme, then one page per theme. Everything (Arabic,
    # occasion, meaning, source) is in build/data/duas.json; assets/duas.js only copies.
    deen_sub_page("duas", '<div class="themes">' + "".join(
        f'<a class="theme" href="/alhamdulillah/duas/{p["slug"]}/" dir="rtl" data-t-dir="1">'
        f'<span class="cover-empty deen-cover dua-cover"{tr_ar(p["name"], False)}</span>'
        f'<h3{tr_ar(p["name"], False)}</h3><p class="caption"{tr_ar(p["cap"], False)}</p>'
        f'<small{tr_ar(dua_small(n_duas(p)), False)}</small></a>' for p in duas) + "</div>",
        "Authentic duas in Arabic by theme, with their meaning in English and French and their source.")

    def dua_card(d):
        ar = f'﴿{d["t"]}﴾' if d.get("q") else d["t"]
        w = d["w"]
        return (f'<div class="dua"><p class="dua-when"{tr(w[2], w[1], w[0], "ar")}</p>'
                f'<p class="dua-ar{" dua-q" if d.get("q") else ""}" lang="ar" dir="rtl" translate="no">{e(ar)}</p>'
                f'<p class="dua-tr"{tr(d["en"], d["fr"], "", "ar")}</p>'
                f'<p class="dua-foot"><a href="{e(d["u"])}" target="_blank" rel="noopener"{tr(d["s"][2], d["s"][1], d["s"][0], "ar")}</a>'
                f'<button type="button" class="dua-copy"{tr("Copy", "Copier", "نسخ", "ar")}</button></p></div>')

    for i, p in enumerate(duas):
        dn = DEEN_SUB["duas"][0]
        jump = "".join(f'<a href="#d{j}"{tr_ar(g_["name"], False)}</a>' for j, g_ in enumerate(p["groups"], 1))
        groups = "".join(f'<section class="dua-group" id="d{j}"><h2{tr_ar(g_["name"], False)}</h2>'
                         + "".join(map(dua_card, g_["duas"])) + "</section>" for j, g_ in enumerate(p["groups"], 1))
        others = " ".join(f'<a class="btn outline" href="/alhamdulillah/duas/{o["slug"]}/"{tr_ar(o["name"], False)}</a>'
                          for o in duas if o is not p)
        page(f'alhamdulillah/duas/{p["slug"]}', f'{p["name"][2]} – {dn[2]}', f"""<div class="wrap narrow deen" dir="rtl" data-t-dir="1">
<div class="deen-band" aria-hidden="true"></div>
<p class="eyebrow"><a href="/alhamdulillah/" lang="ar" translate="no">{DEEN_NAME}</a> · <a href="/alhamdulillah/duas/"><span{tr_ar(dn, False)}</span></a></p>
<h1{tr_ar(p["name"], False)}</h1>
<p class="lead"{tr_ar(p["cap"], False)}</p>
<nav class="dua-jump">{jump}</nav>
{groups}
<p class="tf-credits"{tr_ar(("The Arabic is taken as it is from quran.com and sunnah.com. The meanings are approximate, written by AI (Claude). Selection from an idea by Karim Ben Khalifa.",
                              "L’arabe est repris tel quel de quran.com et sunnah.com. Les sens sont approchés, écrits par IA (Claude). Sélection d’après une idée de Karim Ben Khalifa.",
                              "النص العربي منقول كما هو من quran.com وsunnah.com. اختيار وترتيب بالذكاء الاصطناعي (Claude) من فكرة كريم بن خليفة."), False)}</p>
<div class="more">{others}</div>
</div>
<script src="/assets/duas.js?v={DUAS_V}" defer></script>""", "deen", html.unescape(p["cap"][0]))

    # Free pages: same look as an article, back link to their theme
    def free_page(hub, slug, title, desc, body):
        hn = HUBS[hub][0]
        return page_html(f"{hub}/{slug}", html.unescape(title), f"""<div class="wrap narrow">
<article>
<p class="eyebrow"><a href="/{hub}/"><span{tr(*hn)}</span></a></p>
<h1 dir="auto">{title}</h1>
{body}
</article>
<div class="more"><a class="btn outline" href="/{hub}/"><span{tr(*("← " + n for n in hn))}</span></a></div>
</div>""", f"{hub}/{slug}", html.unescape(desc) or html.unescape(title), back=True)

    # Read › Links: cards added from /manage/ (Publier › Liens, manage/links.js), below the picture.
    # One card per category (link-cats.json), the one with the newest link first. Each opens the
    # page of the category, /read/links/#c-<slug>: a section of this same file, shown alone by
    # the stylesheet (.lk-sec:target), so a new category needs no file and no script. A link
    # without a known category goes to "misc". Same markup as block() in manage/links.js.
    def links_block():
        def card(l):
            t = f'<b dir="auto">{e(l["title"])}</b>'
            pic = (f'<span class="lk-pic"><img src="{e(l["image"])}" alt="" loading="lazy" width="800" height="500"></span>{t}'
                   if l.get("image") else f'<span class="lk-pic lk-no">{t}</span>')
            txt = f'<span class="lk-txt" dir="auto">{e(l["text"])}</span>' if l.get("text") else ""
            return (f'<a class="lk" href="{e(l["url"])}" target="_blank" rel="noopener">{pic}{txt}<small translate="no">{e(l["host"])} ↗</small></a>')
        cats, links, out = _opt_json("link-cats.json", []), _opt_json("links.json", []), []
        known = {c["slug"] for c in cats}
        for c in cats:
            mine = [l for l in links if (l.get("cat") if l.get("cat") in known else "misc") == c["slug"]]
            if mine:
                name = tr(c["en"], c["fr"], c["ar"]) if c.get("en") else f' dir="auto">{e(c["name"])}'
                last, n = max(mine, key=lambda l: l["id"]), len(mine)
                pic = (f'<img src="{e(last["image"])}" alt="" loading="lazy">' if last.get("image")
                       else f'<span class="cover-empty" translate="no">{e(last["host"])}</span>')
                many = tr("1 link", "1 lien", "رابط واحد") if n == 1 else tr(f"{n} links", f"{n} liens", f"عدد الروابط: {n}")
                out.append((last["id"],
                            f'<a class="theme" href="#c-{c["slug"]}">{pic}<h3{name}</h3><small{many}</small></a>',
                            f'<section class="lk-sec" id="c-{c["slug"]}"><p class="lk-back"><a href="#"{tr("← Links", "← Liens", "← روابط")}</a></p>'
                            f'<h2{name}</h2><div class="lks">{"".join(map(card, mine))}</div></section>'))
        out.sort(key=lambda x: x[0], reverse=True)
        return "<!--links-->" + ('<div class="themes">' + "".join(x[1] for x in out) + "</div>" + "".join(x[2] for x in out) if out else "") + "<!--/links-->\n"

    for pg in CATS.get("pages", []):
        body = open(os.path.join(DATA, "pages", pg["slug"] + ".html"), encoding="utf-8").read()
        if (pg["hub"], pg["slug"]) == ("read", "links"):
            body = body + links_block()
        write(f'{pg["hub"]}/{pg["slug"]}', free_page(pg["hub"], pg["slug"], e(pg["title"]), _x(pg.get("summary", "")), body))

    # Templates for /admin/, which writes new articles, categories and pages without
    # running this script (build/data/shell.json). @@…@@ are filled in by manage/manage.js.
    P = "@@"
    shell = {k: article(k, P + "TITLE" + P, P + "DATE" + P, P + "BODY" + P, P + "DESC" + P,
                        P + "CAT" + P, P + "CATNAME" + P) for k in SECTIONS}
    shell["cat:car"] = theme_page("@@SLUG@@", "@@NAME@@", "@@INTRO@@", [], btns="@@MORE@@")
    shell["cat:art"] = coll_page("@@SLUG@@", "@@NAME@@", "", "@@INTRO@@", [])
    shell["cat:insp"] = insp_page("@@SLUG@@", "@@NAME@@", "@@INTRO@@", [], others="@@MORE@@")
    shell["cat:blog"] = bcat_page("@@SLUG@@", "@@NAME@@", "@@INTRO@@", [])
    shell["cat:vid"] = vcat_page("@@SLUG@@", "@@NAME@@", "@@INTRO@@", [])
    for hub in HUBS:
        shell["page:" + hub] = free_page(hub, "@@SLUG@@", "@@TITLE@@", "@@DESC@@", "@@BODY@@")
    with open(os.path.join(DATA, "shell.json"), "w", encoding="utf-8") as f:
        json.dump(shell, f, ensure_ascii=False, indent=1)

    # Literature: one page per novel, read like a book. Each part is retold live by an
    # AI (assets/free-ai.js) in the visitor's browser (assets/lit-story.js), the same way as
    # القرآن حكاية. Books and their parts: build/data/literature.json. Nothing stored here.
    def lit_cover(title, sub):
        return (f'<span class="cover-empty lit-cover"><b{tr(*title)}</b>'
                f'<small{tr(*sub)}</small></span>')

    def lit_flag(colors):
        # Small flag in the corner of a country card: horizontal stripes, drawn in SVG
        # (flag emojis don't show on Windows).
        # A dict adds a triangle at the hoist, e.g. the pan-Arab flag.
        tri = colors.get("triangle") if isinstance(colors, dict) else None
        # "vertical": stripes side by side (France); "canton": blue corner with stars (United States).
        vertical = isinstance(colors, dict) and colors.get("vertical")
        canton = colors.get("canton") if isinstance(colors, dict) else None
        colors = colors["stripes"] if isinstance(colors, dict) else colors
        h = (30 if vertical else 20) / len(colors)
        rects = "".join(f'<rect x="{i * h:g}" width="{h:g}" height="20" fill="{c}"/>' if vertical else
                        f'<rect y="{i * h:g}" width="30" height="{h:g}" fill="{c}"/>' for i, c in enumerate(colors))
        if canton:
            rects += f'<rect width="13" height="10.77" fill="{canton}"/>' + "".join(
                f'<circle cx="{x:g}" cy="{y:g}" r=".7" fill="#fff"/>' for y in (2, 5.4, 8.8) for x in (2, 5, 8, 11))
        if tri:
            rects += f'<path d="M0 0L13 10L0 20Z" fill="{tri}"/>'
        return f'<svg class="lit-flag" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">{rects}</svg>'

    def when(b):
        return f'<span{tr(*b["when"])}</span>' if b.get("when") else str(b["year"])

    def life(a):
        return tuple(a.get("life_t") or (a["life"],) * 3)

    def lit_crumbs(*links):
        # Eyebrow path: Literature · Russian literature · Author
        out = [f'<a href="/literature/"><span{tr("Literature", "Littérature", "أدب")}</span></a>']
        out += [f'<a href="{h}"><span{tr(*n)}</span></a>' if h else f'<span{tr(*n)}</span>' for h, n in links]
        return '<p class="eyebrow lit-path">' + " · ".join(out) + "</p>"

    def n_word(n, en, fr, ar):
        # Arabic: one, two, 3 to 10, then 11 and more
        one, two, many = {"كتب": ("كتاب واحد", "كتابان", "كتابًا"), "كتّاب": ("كاتب واحد", "كاتبان", "كاتبًا"),
                          "أقسام": ("قسم واحد", "قسمان", "قسمًا")}[ar]
        ar_n = one if n == 1 else two if n == 2 else f"{n} {ar if n <= 10 else many}"
        return (f"{n} {en}{'s' if n > 1 else ''}", f"{n} {fr}{'s' if n > 1 else ''}", ar_n)

    LIT_TAIL = "Great novels told as easy, detailed stories, part after part, with a read-aloud button."

    # 1. /literature/: one card per country, with its small flag
    countries = ""
    for sh in by_latest(lit["shelves"], lambda x: dates.get(f'/literature/{x["slug"]}/', "")):
        nb, na = len(sh["books"]), len(sh["authors"])
        countries += (f'<a class="theme lit-country" href="/literature/{sh["slug"]}/">'
                      f'<span class="lit-cover-wrap">{lit_cover(sh["name"], n_word(na, "writer", "écrivain", "كتّاب"))}{lit_flag(sh["flag"])}</span>'
                      f'<h3><span{tr(*sh["name"])}</span></h3><p class="caption"{tr(*sh["pitch"], dir_=True)}</p>'
                      f'<small><span{tr(*n_word(nb, "book", "livre", "كتب"))}</span></small></a>')
    page("literature", "Literature", f"""<div class="wrap lit">
{page_head_open("literature")}<p class="eyebrow">Literature · {n_books} books</p>
<h1><span{tr("Literature", "Littérature", "أدب")}</span></h1>
<p class="lead"{tr("Great novels read like a book, sorted by country, then by writer. Each one is told part after part, in detail, as one easy story, with a button to listen to it.",
                   "De grands romans qui se lisent comme un livre, rangés par pays, puis par écrivain. Chacun est raconté partie après partie, en détail, comme une seule histoire facile à suivre, avec un bouton pour l’écouter.",
                   "روايات عظيمة تُقرأ ككتاب، مرتّبة حسب البلد ثم حسب الكاتب. كل رواية تُروى قسمًا بعد قسم، بالتفصيل، كحكاية واحدة سهلة، مع زرّ للاستماع إليها.", dir_=True)}</p></div></header>
<div class="themes">{countries}</div>
</div>""", "literature", LIT_TAIL + " Sorted by country and writer: Dostoevsky, Tolstoy, Mahfouz, Kanafani, Hugo, Twain, Cervantes and more.", back=True)

    def book_url(sh, b):
        return f'/literature/{sh["slug"]}/{b["author_slug"]}/{b["slug"]}/'

    for sh in lit["shelves"]:
        authors = [dict(a, books=sorted((b for b in sh["books"] if b["author_slug"] == a["slug"]), key=lambda b: b["year"]))
                   for a in sh["authors"]]
        authors = [a for a in authors if a["books"]]
        here = f'/literature/{sh["slug"]}/'

        # 2. Country page: one card per writer
        cards = "".join(
            f'<a class="theme" href="{here}{a["slug"]}/">{lit_cover(a["name"], life(a))}'
            f'<h3><span{tr(*a["name"])}</span></h3><p class="caption"{tr(*a["bio"], dir_=True)}</p>'
            f'<small><span{tr(*n_word(len(a["books"]), "book", "livre", "كتب"))}</span></small></a>'
            for a in authors)
        page(f"literature/{sh['slug']}", f"{sh['name'][0]} – Literature", f"""<div class="wrap lit">
<header class="page-head no-cover"><div>{lit_crumbs()}
<h1 class="lit-h1">{lit_flag(sh["flag"])}<span{tr(*sh["name"])}</span></h1>
<p class="lead"{tr(*sh["pitch"], dir_=True)}</p></div></header>
<div class="themes">{cards}</div>
</div>""", "literature", f"{sh['name'][0]}: the writers and their great novels, told as easy stories.", back=True)

        # 3. Writer page: the list of his works
        order = [(a, b) for a in authors for b in a["books"]]
        for a in authors:
            items = "".join(
                f'<div class="post-item noimg lit-work"><div>'
                f'<h2><a href="{book_url(sh, b)}"><span{tr(*b["title"])}</span></a></h2>'
                f'<span class="date">{when(b)} · <span{tr(*n_word(len(b["parts"]), "part", "partie", "أقسام"))}</span></span>'
                f'<span class="read-more"{tr("Read the story", "Lire le récit", "اقرأ الحكاية")}</span></div></div>'
                for b in a["books"])
            page(f"literature/{sh['slug']}/{a['slug']}", f"{a['name'][0]} – Literature", f"""<div class="wrap narrow lit">
<header class="page-head no-cover"><div>{lit_crumbs((here, sh["name"]))}
<h1><span{tr(*a["name"])}</span></h1>
<p class="lit-life"><span{tr(*life(a))}</span></p>
<p class="lead"{tr(*a["bio"], dir_=True)}</p></div></header>
<div class="post-list">{items}</div>
<div class="more"><a class="btn outline" href="{here}"><span{tr("← All the writers", "← Tous les écrivains", "→ كل الكتّاب")}</span></a></div>
</div>""", "literature", f"{a['name'][0]} ({a['life']}): his novels, each told as an easy, detailed story.", back=True)

        # 4. Book page: the story, read like a book (assets/lit-story.js)
        for i, (a, b) in enumerate(order):
            def mini(x):
                return {"slug": x[1]["slug"], "title": x[1]["title"], "url": book_url(sh, x[1])} if x else None
            info = {k: b[k] for k in ("slug", "title", "author", "year", "wiki", "parts", "when", "kind", "hint", "essay", "source") if k in b}
            if sh.get("hint") and "hint" not in info:
                info["hint"] = sh["hint"]
            data = json.dumps({"book": info,
                               "prev": mini(order[i - 1] if i > 0 else None),
                               "next": mini(order[i + 1] if i + 1 < len(order) else None)},
                              ensure_ascii=False).replace("</", "<\\/")
            aurl = f"{here}{a['slug']}/"
            credits = tr("Original text: Wikisource (English translation by W. K. Marriott, 1908, public domain), and Wikipedia. The retelling is written live by free AIs, without account, and kept only in your browser; nothing is stored on this site.",
                              "Texte d’origine : Wikisource (traduction anglaise de W. K. Marriott, 1908, domaine public), et Wikipédia. Le récit est écrit en direct par des IA gratuites, sans compte, et gardé seulement dans votre navigateur ; rien n’est stocké sur ce site.",
                              "النص الأصلي: ويكي مصدر (ترجمة إنجليزية لـ W. K. Marriott، 1908، ملكية عامة)، وويكيبيديا. الحكاية يكتبها ذكاء اصطناعي مجاني بلا حساب وتُحفظ في متصفحك فقط، ولا يُخزَّن شيء في هذا الموقع.", dir_=True) if b.get("source") else tr("Plot reminder: Wikipedia. The story is written live by free AIs, without account, and kept only in your browser; nothing is stored on this site.",
                          "Rappel de l’intrigue : Wikipédia. Le récit est écrit en direct par des IA gratuites, sans compte, et gardé seulement dans votre navigateur ; rien n’est stocké sur ce site.",
                          "ملخّص الأحداث للتذكير: ويكيبيديا. الحكاية يكتبها ذكاء اصطناعي مجاني بلا حساب وتُحفظ في متصفحك فقط، ولا يُخزَّن شيء في هذا الموقع.", dir_=True)
            page(book_url(sh, b).strip("/"), f"{b['title'][0]} – Literature", f"""<div class="wrap narrow lit">
{lit_crumbs((here, sh["name"]), (aurl, a["name"]))}
<h1><span{tr(*b["title"])}</span></h1>
<p class="lead"{tr(*b["pitch"], dir_=True)}</p>
<div id="lit-app" class="quran-story lit-story"><p class="qs-muted"{tr("Loading…", "Chargement…", "جارٍ التحميل…")}</p></div>
<script type="application/json" id="lit-data">{data}</script>
<p class="tf-credits"{credits}</p>
<script src="/assets/free-ai.js?v={AI_V}" defer></script>
<script src="/assets/lit-story.js?v={LIT_V}" defer></script>
<div class="more"><a class="btn outline" href="{aurl}"><span{tr("← " + a["name"][0], "← " + a["name"][1], "→ " + a["name"][2])}</span></a></div>
</div>""", "literature", f"{b['title'][0]} by {b['author'][0]} ({b['year']}), {'explained' if b.get('essay') else 'told'} part after part as an easy, detailed story you can read or listen to.", back=True)

            # Old address /literature/<book>/ sends to the new one (links and bookmarks keep working).
            # Only the first books (Russian) ever had such an address.
            if sh["slug"] != "russian":
                continue
            old = os.path.join(ROOT, "literature", b["slug"], "index.html")
            os.makedirs(os.path.dirname(old), exist_ok=True)
            with open(old, "w", encoding="utf-8") as f:
                u = book_url(sh, b)
                f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{e(b["title"][0])}</title>'
                        f'<meta name="robots" content="noindex"><link rel="canonical" href="{u}">'
                        f'<script>location.replace("{u}" + location.hash)</script>'
                        f'<meta http-equiv="refresh" content="0; url={u}"></head>'
                        f'<body><a href="{u}">{e(b["title"][0])}</a></body></html>\n')

    # News: hub with one card per domain, then one page per domain
    def sources(feeds):
        return " · ".join(f["name"] for f in feeds)

    news_cards = "".join(
        f'<a class="theme" href="/news/{s}/"><span class="cover-empty news-{s}">{n}</span>'
        f'<h3>{n}</h3><p class="caption">{c}</p><small>{sources(f)}</small></a>'
        for s, n, c, f in NEWS
    )
    page("news", "News", f"""<div class="wrap">
{page_head_open("news")}<p class="eyebrow">News · {len(NEWS)} domains</p>
<h1>News</h1>
<p class="lead">Live headlines from news sites we follow, sorted by domain. Pick one to read.</p></div></header>
<div class="themes">{news_cards}</div>
</div>""", "news", "Live headlines on politics, tech and more, from news sites followed by Karim Ben Khalifa.", back=True)

    def feed_block(f):
        lang = f["lang"]
        gn = ' data-gn="1"' if f.get("gn") else ""
        return (f'<section class="news-feed" data-feed="{e(f["url"])}" data-lang="{lang}" data-home="{e(f["site"])}" data-name="{e(f["name"])}"{gn}>'
                f'<h2><a href="{e(f["site"])}" target="_blank" rel="noopener">{e(f["name"])}</a></h2>'
                f'<ul class="news-list" lang="{lang}" dir="{"rtl" if lang == "ar" else "ltr"}"><li class="news-wait">{NEWS_WAIT[lang]}</li></ul></section>')

    for s, n, c, feeds in NEWS:
        others = "".join(f'<a class="btn outline" href="/news/{s2}/">{n2}</a>' for s2, n2, _, _ in NEWS if s2 != s)
        page(f"news/{s}", f"{n} – News", f"""<div class="wrap">
<p class="eyebrow"><a href="/news/">News</a> · {n}</p>
<h1>{n}</h1>
<p class="lead">{c} Headlines from {sources(feeds).replace(" · ", ", ")}, loaded live in your browser. Each headline opens the full story on the source's site.</p>
<div class="news-feeds">{"".join(feed_block(f) for f in feeds)}</div>
<script src="/assets/news.js" defer></script>
<div class="more"><p class="eyebrow">More news</p><div class="btns">{others}<a class="btn outline" href="/news/">All domains</a></div></div>
</div>""", "news", f"{n}: live headlines from {sources(feeds).replace(' · ', ', ')}.")

    # Random: a new draw every 5 minutes, made by assets/random.js in the visitor's
    # browser (image themes, scary lists and YouTube channels are listed in that file; the news feeds
    # are the NEWS list above). Nothing stored here, nothing to update.
    feeds = json.dumps([{"name": f["name"], "url": f["url"], "lang": f["lang"], "gn": bool(f.get("gn"))}
                        for *_, fl in NEWS for f in fl], ensure_ascii=False)

    def rnd_card(key, label, title):
        return (f'<section class="rnd-card" id="rnd-{key}"><p class="eyebrow">{label}</p>'
                f'<h2>{title}</h2><div class="rnd-body"><p class="rnd-wait">Drawing…</p></div></section>')

    def clock_face(label, tz, cls=""):
        ticks = "".join(
            f'<line x1="100" y1="{10 if i % 3 == 0 else 15}" x2="100" y2="{24 if i % 3 == 0 else 22}" '
            f'transform="rotate({i * 30} 100 100)" class="tick"/>' for i in range(12))
        return (f'<div class="clock{cls}" data-tz="{tz}"><svg viewBox="0 0 200 200" role="img" aria-label="Clock: {label}">'
                f'<circle cx="100" cy="100" r="96" class="face"/>{ticks}'
                '<line x1="100" y1="100" x2="100" y2="56" class="hand h"/>'
                '<line x1="100" y1="108" x2="100" y2="30" class="hand m"/>'
                '<line x1="100" y1="116" x2="100" y2="22" class="hand s"/>'
                '<circle cx="100" cy="100" r="6" class="pin"/></svg>'
                f'<div class="clock-info"><div class="clock-city">{label}</div>'
                '<div class="clock-time" translate="no">--:--:--</div>'
                '<div class="clock-date" translate="no">&nbsp;</div></div></div>')

    (tn_l, tn_z), = CLOCKS
    clocks_html = f'<div class="clocks-row main">{clock_face(tn_l, tn_z, " big")}</div>'
    # Under Tunis: the same clock at the visitor's own time (assets/clocks.js reads their time zone).
    clocks_html += f'<div class="clocks-row main you-clock">{clock_face("Your time", "local", " big")}</div>'

    # "You, right now": map of where the visitor is and what their browser tells
    # (assets/visitor.js), and how many people are on the site (assets/online.js).
    you_html = """<section class="you" id="you" aria-labelledby="you-h">
<header><p class="eyebrow">You, right now</p><h2 id="you-h">Where you're reading this from</h2>
<p>What your browser tells any website about you, worked out right here and shown to you only.</p></header>
<div class="you-online"><span class="you-dot" aria-hidden="true"></span><b id="you-online" translate="no">…</b> <span class="you-online-txt">counting visitors…</span></div>
<div class="you-mapbar"><span id="you-acc">Looking for your place…</span><button type="button" class="btn outline" id="you-precise">📍 Show my exact spot</button></div>
<dl class="you-list" id="you-list"></dl>
<p class="you-note">Your place comes first from your internet address (IP), which usually gives the city. For the exact spot, the button asks your browser, and your browser asks you first: no website can know it without your yes. Nothing here is saved or sent to this site. The IP and place are looked up by free services (GeoJS, ipwho.is or ipapi.co), the exact address comes from OpenStreetMap, and the visitor count only uses an anonymous random number.</p>
</section>"""

    page("random", "Random", f"""<div class="wrap">
<header class="rnd-banner"><p class="eyebrow">Random · new picks every 5 minutes</p>
<h1>Random</h1>
<p class="lead">A beautiful image or artwork, a video on Palestine or Islam, a video on AI or the news, a headline, an article to learn something, and further down a scary picture with a scary story, picked at random and shown right here on the page. Every 5 minutes, there's a new draw.</p>
<div class="clocks">{clocks_html}</div></header>
{you_html}
<div class="rnd-clock" id="random" data-feeds="{e(feeds)}">
<span>Draw <b id="rnd-draw">…</b></span>
<span>Next draw in <b id="rnd-left">…</b> <small>(at <span id="rnd-at">…</span>, your time)</small></span>
<button type="button" class="btn" id="rnd-ready" hidden>New draw ready: show it</button>
</div>
<div class="rnd-grid">
{rnd_card("photo", "Look", "An image")}
{rnd_card("pal", "Watch", "Palestine and Islam")}
{rnd_card("ai", "Watch", "AI and the news")}
{rnd_card("news", "Catch up", "A headline")}
{rnd_card("read", "Read", "An article to learn something")}
</div>
<section class="rnd-dark">
<header><p class="eyebrow">After dark</p><h2>Something scary</h2><p>A frightening picture, then a frightening story told in a few key points. Not for the faint-hearted.</p></header>
<div class="rnd-grid">
{rnd_card("fear-img", "Look… if you dare", "A scary picture")}
{rnd_card("fear-story", "Read… if you dare", "A scary story")}
</div>
</section>
<section class="rnd-about">
<h2>How Random works</h2>
<p>Time is cut into 5-minute slots, and each slot has a number: that's the draw number above. The page uses it to pick its seven items, so everyone who opens Random during the same slot gets the same picks. When the countdown reaches zero, the page draws again by itself. If you're in the middle of a video, it waits: a button lets you see the new draw when you're done.</p>
<p>Nobody chooses what comes out, and nobody updates this page. Everything happens in your browser, straight from the web, and everything is shown here:</p>
<ul>
<li><b>The image</b> is either a photo or a picture from Wikimedia Commons' "featured pictures" (the ones its community rates as the very best, all under free licences), on architecture, the city, art, history or technology, or a painting, drawing or print from the public-domain collection of the Art Institute of Chicago. It stays the same for the whole draw. Tap it to open its original page; its author and licence are written under it.</li>
<li><b>The videos</b> are taken from the latest uploads of a few YouTube channels, in Arabic, French and English, so they stay recent. One is about Palestine or Islam (Middle East Eye, Al Jazeera, Yaqeen Institute, OnePath Network), the other about artificial intelligence or the news (Two Minute Papers, Google DeepMind, France 24, Al Jazeera). Tap the picture and the video plays here.</li>
<li><b>The headline</b> comes from one of the news sites on our <a href="/news/">News</a> page, with its summary. The full story stays on the news site, which owns it.</li>
<li><b>The article</b> comes from Wikipedia, out of a list of {{articles}} articles we chose on history, Islam, Palestine, culture and general knowledge. You can read all of it here, in its box.</li>
<li><b>After dark</b>, the scary picture is an old artwork from the Art Institute of Chicago (skeletons, devils, Goya, danses macabres…), never gore. The scary story is a classic tale or legend from Wikipedia (Poe, Dracula, the Flying Dutchman, the ghoul, La Llorona…). Your browser picks a few sentences from the story's plot on its own and shows them as key points, with a link to read it all.</li>
</ul>
<p>Each item also has a link to its original page. Nothing about you is stored on this site. Your browser only keeps the current picks until the next draw, so they don't change if you reload. Videos play through YouTube's privacy-enhanced player, and images load straight from Wikimedia Commons and the Art Institute of Chicago. If a source doesn't answer, its card says so and offers a link instead.</p>
<p>Content is in English; the EN / FR / عربي buttons at the top translate the page.</p>
</section>
</div>
<script src="/assets/clocks.js?v={CLOCKS_V}" defer></script>
<script src="/assets/visitor.js?v={VISITOR_V}" defer></script>
<script src="/assets/random.js" defer></script>""".replace("{articles}", str(ARTICLES_COUNT)), "random",
         "A beautiful image or artwork, a video on Palestine, Islam, AI or the news, a headline, a Wikipedia article and a scary story, picked at random every 5 minutes.", back=True)

    # Back then (in Random): the whole site inside an old system (assets/backthen.js, .css).
    # The sections and the pages are read live: nothing to update here.
    def bt_pick(k, name, year):
        ics = '<i class="m-ic"></i>' * 3
        if k == "ios":
            mini = '<i class="m-phone"></i><i class="m-apps">' + "".join(
                f'<s style="--c:{c}"></s>' for c in ("#c93636", "#2b6cc4", "#2f8a3c", "#c27a10", "#7c3aa8", "#0a7d72", "#37618a", "#a61f53", "#b8431f")) + "</i>"
        elif k in ("ios27", "ipad"):
            cs = ("#c93636", "#2b6cc4", "#2f8a3c", "#c27a10", "#7c3aa8", "#0a7d72", "#37618a", "#a61f53", "#b8431f", "#2b6cc4", "#c27a10", "#0a7d72")
            mini = ('<i class="m-pane"></i>' + ('<i class="m-isle"></i>' if k == "ios27" else "") + '<i class="m-gapps">'
                    + "".join(f'<s style="--c:{c}"></s>' for c in (cs[:9] if k == "ios27" else cs)) + '</i><i class="m-gdock"></i>')
        elif k == "81":
            mini = '<i class="m-tiles">' + "".join(
                f'<s style="--tile:{c}"></s>' for c in ("#0a7d72", "#b8431f", "#2b6cc4", "#c27a10", "#a61f53", "#2f8a3c", "#37618a", "#7a3fc0")) + '</i><i class="m-bar"></i><i class="m-start"></i>'
        else:
            mini = ics + '<i class="m-win"></i><i class="m-title"></i><i class="m-bar"></i><i class="m-start"></i>'
        return (f'<button type="button" class="bt-pick" data-os="{k}"><span class="bt-mini os-{k}" aria-hidden="true">{mini}</span>'
                f'<b translate="no">{name}</b><small translate="no">{year}</small></button>')

    page("fun/back-then", "Back then", f"""<link rel="stylesheet" href="/assets/backthen.css?v={BT_CSS_V}">
<div class="wrap">
<p class="eyebrow"><a href="/fun/"><span{tr("Fun", "Détente", "ترفيه")}</span></a> · <span translate="no">1995 – 2026</span></p>
<h1><span{tr("Back then", "Back then", "Back then")}</span></h1>
<p class="lead"{tr(*BT_LEAD, dir_=True)}</p>
<div class="bt-grid">
{"".join(bt_pick(*x) for x in BT_SYSTEMS)}
</div>
<p class="bt-note"{tr("To come back to today: Start › Shut down. On iPhone and iPad: the Shut down icon.", "Pour revenir à aujourd’hui : Démarrer › Arrêter. Sur iPhone et iPad : l’icône Arrêter.", "للعودة إلى اليوم: ابدأ ‹ إيقاف التشغيل. على آيفون وآيباد: أيقونة إيقاف التشغيل.", dir_=True)}</p>
</div>
<script src="/assets/backthen.js?v={BT_JS_V}" defer></script>""", "fun", BT_LEAD[0])

    # Decades (in Fun): three layouts filled in the visitor's browser from the site's own data.
    page("fun/decades", DK_NAME[0], f"""<link rel="stylesheet" href="/assets/decades.css?v={DK_V["decades.css"]}">
<div class="wrap">
<p class="eyebrow"><a href="/fun/"><span{tr("Fun", "Détente", "ترفيه")}</span></a> · <span translate="no">1920 – 1960 – 1990</span></p>
<h1><span{tr(*DK_NAME)}</span></h1>
<p class="lead"{tr(*DK_LEAD, dir_=True)}</p>
<div class="dk-pick" translate="no">
{"".join(f'<a href="#19{d}0"><span class="dk-mini d{d}0" aria-hidden="true"><i></i><i></i><i></i></span>19{d}0</a>' for d in (2, 6, 9))}
</div>
</div>
<script src="/assets/decades.js?v={DK_V["decades.js"]}" defer></script>""", "fun", DK_LEAD[0])

    # Their old addresses in Random (December 2026) send here, with the system or decade asked for (#xp, #1920)
    for was, t in (("back-then", "Back then"), ("decades", DK_NAME[0])):
        u = f"/fun/{was}/"
        old = os.path.join(ROOT, "random", was, "index.html")
        os.makedirs(os.path.dirname(old), exist_ok=True)
        with open(old, "w", encoding="utf-8") as f:
            f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{t}</title><meta name="robots" content="noindex">'
                    f'<link rel="canonical" href="{u}"><script>location.replace("{u}" + location.hash)</script>'
                    f'<meta http-equiv="refresh" content="1; url={u}"></head><body><a href="{u}">{t}</a></body></html>\n')

    # Time map (in Learn): maps and articles are read live in the visitor's browser.
    page("learn/time-map", "Time map", f"""<link rel="stylesheet" href="/assets/timemap.css?v={TM_V["timemap.css"]}">
<div class="wrap">
<p class="eyebrow"><a href="/learn/"><span{tr("Learn", "Apprendre", "تعلّم")}</span></a> · <span{tr("10,000 BC – 2010", "10 000 av. J.-C. – 2010", "10000 ق.م – 2010")}</span></p>
<h1><span{tr("Time map", "Carte du temps", "خريطة الزمن")}</span></h1>
<p class="lead"{tr(*TM_LEAD, dir_=True)}</p>
<div id="tm"></div>
<p class="tm-credit"{tr("Old borders are approximate: they show an order of size, not an exact line. Texts: Claude · Ideator: Karim Ben Khalifa.", "Les frontières anciennes sont approximatives : elles donnent un ordre de grandeur, pas un tracé exact. Textes : Claude · Idéateur : Karim Ben Khalifa.", "الحدود القديمة تقريبية: تعطي فكرة عن الاتساع لا خطًا دقيقًا. النصوص: Claude · صاحب الفكرة: كريم بن خليفة.", dir_=True)}</p>
<p class="tm-credit" translate="no">Maps: <a href="https://github.com/aourednik/historical-basemaps" target="_blank" rel="noopener">historical-basemaps</a>, André Ourednik (GPL-3.0) · Natural Earth · <a href="https://www.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA 4.0)</p>
</div>
<script src="/assets/timemap-data.js?v={TM_V["timemap-data.js"]}" defer></script>
<script src="/assets/timemap.js?v={TM_V["timemap.js"]}" defer></script>""", "learn", TM_LEAD[0])
    # Your psychology (in Learn): answers stay in the visitor's browser, no account.
    page("learn/your-psychology", PSY_NAME[0], f"""<link rel="stylesheet" href="/assets/psychology.css?v={PSY_V["psychology.css"]}">
<div class="wrap">
<p class="eyebrow"><a href="/learn/"><span{tr("Learn", "Apprendre", "تعلّم")}</span></a> · <span{tr("8 × 10 questions", "8 × 10 questions", "8 × 10 أسئلة")}</span></p>
<h1><span{tr(*PSY_NAME)}</span></h1>
<p class="lead"{tr(*PSY_LEAD, dir_=True)}</p>
<div id="psy" class="psy" translate="no"></div>
<p class="psy-note"{tr("Made to get to know yourself a little and to talk about it with others. It is not a medical test or a diagnosis. No account: your answers stay on your device. Texts: Claude · Ideator: Karim Ben Khalifa.", "Fait pour mieux se connaître et en parler avec les autres. Ce n’est ni un test médical ni un diagnostic. Sans compte : tes réponses restent sur ton appareil. Textes : Claude · Idéateur : Karim Ben Khalifa.", "وُضع لتتعرف على نفسك أكثر وتتحدث عن ذلك مع غيرك. ليس اختبارًا طبيًا ولا تشخيصًا. بلا حساب: إجاباتك تبقى على جهازك. النصوص: Claude · صاحب الفكرة: كريم بن خليفة.", dir_=True)}</p>
</div>
<script src="/assets/psychology-data.js?v={PSY_V["psychology-data.js"]}" defer></script>
<script src="/assets/psychology.js?v={PSY_V["psychology.js"]}" defer></script>""", "learn", PSY_LEAD[0])
    # Its old address in Read (December 2026) sends here, with the year asked for (#1200)
    u = "/learn/time-map/"
    old = os.path.join(ROOT, "read", "time-map", "index.html")
    os.makedirs(os.path.dirname(old), exist_ok=True)
    with open(old, "w", encoding="utf-8") as f:
        f.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Time map</title><meta name="robots" content="noindex">'
                f'<link rel="canonical" href="{u}"><script>location.replace("{u}" + location.hash)</script>'
                f'<meta http-equiv="refresh" content="1; url={u}"></head><body><a href="{u}">Time map</a></body></html>\n')

    # Press review (in Read): articles and pictures are read live in the visitor's browser.
    page("read/press-review", "Press review", f"""<link rel="stylesheet" href="/assets/press-review.css?v={PR_V["press-review.css"]}">
<div class="wrap">
<p class="eyebrow"><a href="/read/"><span{tr("Read", "Lire", "اقرأ")}</span></a></p>
<h1><span{tr(*PR_NAME)}</span></h1>
<p class="lead"{tr(*PR_LEAD, dir_=True)}</p>
<div id="press-review"></div>
<p class="pr-note"{tr("Titles, summaries and pictures belong to the news sites named under each article. Nothing is copied here: the page only shows them, with a link. Idea by Karim Ben Khalifa.", "Les titres, les résumés et les images appartiennent aux sites de presse cités sous chaque article. Rien n’est copié ici : la page les affiche, avec le lien. Idée de Karim Ben Khalifa.", "العناوين والملخصات والصور ملك للمواقع الإخبارية المذكورة تحت كل مقال. لا يُنسخ شيء هنا: الصفحة تعرضها فقط مع الرابط. فكرة كريم بن خليفة.", dir_=True)}</p>
</div>
<script src="/assets/press-review.js?v={PR_V["press-review.js"]}" defer></script>""", "read", PR_LEAD[0])
    # Its old addresses in Fun (Draw It, then Press review, December 2026) send here
    u = "/read/press-review/"
    for was in ("draw-it", "press-review"):
        old = os.path.join(ROOT, "fun", was, "index.html")
        os.makedirs(os.path.dirname(old), exist_ok=True)
        with open(old, "w", encoding="utf-8") as f:
            f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{PR_NAME[0]}</title><meta name="robots" content="noindex">'
                    f'<link rel="canonical" href="{u}"><script>location.replace("{u}")</script>'
                    f'<meta http-equiv="refresh" content="0; url={u}"></head><body><a href="{u}">{PR_NAME[0]}</a></body></html>\n')

    # Play!: seven games written for this site (assets/play.js). They run in the
    # visitor's browser: no server, nothing stored on GitHub, nothing to update.
    # Online play (assets/arena.js): accounts, friends and challenges through the
    # free public MQTT brokers already used by assets/online.js.
    def pick(key, icon, name, sub):
        return (f'<button type="button" class="pl-pick" data-game="{key}" aria-pressed="false">'
                f'<span aria-hidden="true">{icon}</span>{name}<small>{sub}</small></button>')

    page("play", "Play!", f"""<div class="wrap" id="play">
{page_head_open("play")}<p class="eyebrow">Play · free, right here</p>
<h1>Play!</h1>
<p class="lead">Pick a game and it opens below, on this page. Play against the computer, with a friend on the same phone, or online against other players.</p></div></header>
<section id="arena" class="ar" aria-label="Play online"></section>
<h2 class="pl-solo">Play on this phone</h2>
<div class="pl-picks">
{pick("chess", "♞", "Chess", "3 levels")}
{pick("tictactoe", "✕○", "Tic-tac-toe", "Easy or unbeatable")}
{pick("pool", "🎱", "Pool", "Eight-ball")}
{pick("penalties", "⚽", "Penalties", "Shoot-out")}
{pick("uno", "🃏", "UNO", "1 to 3 computers")}
{pick("ludo", "🎲", "Ludo", "2 to 4 players")}
{pick("choice", "🤔", "Your choice", "With a real AI")}
</div>
<div id="play-stage" hidden></div>
<section class="pl-about">
<h2>About these games</h2>
<ul>
<li><b>Chess</b>: all the rules, castling and en passant included. Pawns that reach the end become queens. "Undo" takes back your last move.</li>
<li><b>Tic-tac-toe</b>: on "Unbeatable", the best you can get is a draw.</li>
<li><b>Pool</b>: simplified eight-ball. The first ball you pot sets your group, solids or stripes. Pot one of yours and you play again. Pot the 8 before clearing your group and you lose.</li>
<li><b>Penalties</b>: five kicks each, then sudden death. With two players, the shooter picks a spot, then passes the phone to the keeper.</li>
<li><b>UNO</b>: against one, two or three computers. Match the colour or the symbol of the top card. Skip, Reverse and +2 work as usual; a Wild lets you pick the colour, and a Wild +4 also makes the next player draw four. If nothing matches, draw one card: you can play it right away if it fits. Tap "UNO!" before playing your second-to-last card, or you draw two.</li>
<li><b>Ludo</b>: classic rules, like Ludo King. Against one, two or three computers, or 2 to 4 friends on the same phone, or 2 to 4 players online. A 6 brings a token out and gives another roll, but three 6s in a row lose the turn. Land on a rival's token to send it back home and roll again. Stars and start squares are safe. You need the exact number to reach the middle. First to bring all four tokens home wins.</li>
<li><b>Your choice</b>: three options, each a dream with an annoying catch, and you must take one. A real AI invents the question, bets on your answer, then reacts to it; after every five choices it draws your portrait. Or swap roles: you write the options and the AI has to choose. Free, no account, no number of games to respect. Idea and rules by Karim Ben Khalifa; the questions are written by AI, so they can be odd. What you type is sent to the free AIs of OVHcloud to get an answer: don't write anything private.</li>
</ul>
<h2>Playing online</h2>
<ul>
<li><b>Your account</b>: just a player name and an avatar. No e-mail, no password. A secret key made on your phone proves it's you, so nobody else can use your name.</li>
<li><b>Friends</b>: find a player or pick someone online, tap "Add friend". Once they accept, they're in your Friends list, and you see when they're on Play!.</li>
<li><b>Challenges</b>: tap "Challenge" next to someone who is online, pick a game, and the game opens for both of you as soon as they accept. Your wins, draws and losses show on your profile. Leaving a game before the end counts as a loss.</li>
<li><b>Ludo with 3 or 4</b>: tap "Challenge" next to someone online and pick Ludo: that opens your table. Then tap "Invite to Ludo" next to up to two more players. Tap "Start now" when you like; with four players it starts by itself. If someone leaves, their turns are skipped and the game goes on; the last one left wins.</li>
<li><b>Another phone</b>: in "My account", copy your transfer code and keep it safe. Paste it on another phone to play there with the same account. Anyone who has it can play as you.</li>
<li><b>Privacy</b>: player names, avatars, scores and moves go through a free public relay (MQTT), like a radio channel: nothing is kept on this site. Don't use your real full name if you don't want to.</li>
</ul>
<p>The games were made for this site and run in your browser. No ads. Games against the computer or on the same phone aren't saved: scores disappear when you close the page.</p>
<p>Content is in English; the EN / FR / عربي buttons at the top translate the page.</p>
</section>
</div>
<script src="/assets/arena.js?v={ARENA_V}" defer></script>
<script src="/assets/choice.js?v={CHOICE_V}" defer></script>
<script src="/assets/play.js?v={PLAY_V}" defer></script>""", "play",
         "Free games right on the page: chess, tic-tac-toe, pool, a penalty shoot-out, UNO, Ludo and Your choice, against the computer, an AI, a friend, or other players online.", back=True)


    # With them: a café with fictional regulars played by free AIs (assets/cafe.js).
    page("with-them", "With them", f"""<div class="wrap" id="cafe">
<style>
#cafe-people{{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px}}
.cf-who{{flex:0 0 104px;background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:8px 4px;cursor:pointer;font:inherit;color:inherit;display:flex;flex-direction:column;align-items:center;gap:3px}}
.cf-who[aria-pressed="true"]{{border-color:var(--green);box-shadow:0 0 0 2px var(--green)}}
.cf-who img{{width:72px;height:72px;border-radius:50%;object-fit:cover}}
.cf-who small{{font-size:11px;color:var(--muted);line-height:1.25}}
#cafe-log{{height:55vh;min-height:300px;overflow-y:auto;background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:12px}}
.cf-row{{display:flex;gap:8px;margin:0 0 10px;align-items:flex-start}}
.cf-row img{{width:38px;height:38px;border-radius:50%;object-fit:cover}}
.cf-msg{{background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:6px 12px;max-width:82%}}
.cf-msg p{{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}}
.cf-row.me{{justify-content:flex-end}}
.cf-row.me .cf-msg{{background:var(--green);color:#fff;border-color:var(--green)}}
.cf-typing{{color:var(--muted);font-size:14px;font-style:italic}}
#cafe-form{{display:flex;gap:8px;margin:10px 0}}
#cafe-in{{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 14px;border:1px solid var(--line);border-radius:999px}}
</style>
<header class="page-head no-cover"><div><p class="eyebrow">Fun · the café</p>
<h1 translate="no">With them</h1>
<p class="lead">Six regulars around a table. Sit down, say hello, talk about whatever you like.</p></div></header>
<div id="cafe-door">
<p>The people here are fictional characters played by AI, with faces generated by AI. The talk is frank and for adults only. Your messages go to OVHcloud's free AI service to get an answer, so don't write anything you want to keep secret. The conversation is saved on your device only.</p>
<div class="btns"><button type="button" class="btn" id="cafe-enter">I'm 18 or over, let me in</button></div>
</div>
<div id="cafe-room" hidden>
<div id="cafe-people"></div>
<p id="cafe-with" class="cf-typing">You're at the big table. Tap a face to talk with one person.</p>
<div id="cafe-log" aria-live="polite"></div>
<form id="cafe-form"><input id="cafe-in" maxlength="240" placeholder="Say something…" autocomplete="off" dir="auto"><button class="btn" id="cafe-send">Send</button></form>
<div class="btns"><button type="button" class="btn outline" id="cafe-listen">Let them talk</button><button type="button" class="btn outline" id="cafe-clear">New table</button></div>
<p class="cf-typing">Fictional characters played by AI. Free, so if many messages go out in a minute, they take a short break.</p>
</div>
</div>
<script src="/assets/cafe.js?v={CAFE_V}" defer></script>""", "with-them",
         "A café table with six fictional regulars played by AI. Free, no account.", back=True)

    # Lisicafé: videos of the public Telegram channel t.me/lisicafe (assets/lisicafe.js).
    # Read live in the visitor's browser: nothing stored here, nothing to update.
    page("lisicafe", "Lisicafé", f"""<div class="wrap">
{page_head_open("lisicafe")}<p class="eyebrow">Lisicafé · videos</p>
<h1 translate="no">Lisicafé</h1>
<p class="lead">The videos of Karim's Telegram channel, newest first. They play here, no app or account needed. Use the arrows, swipe, or tap a thumbnail below.</p></div></header>
<div id="lisi"></div>
<section class="lisi-about pl-about">
<h2>About this page</h2>
<p>The videos come straight from the public Telegram channel <a href="https://t.me/lisicafe" target="_blank" rel="noopener" translate="no">@lisicafe</a>. A new video posted there shows up here by itself. Older videos load as you go back through the list.</p>
<p>Videos that can't be played here (too heavy for Telegram to share outside its app, or removed) are left out of the series automatically.</p>
</section>
</div>
<script src="/assets/lisicafe.js?v={LISI_V}" defer></script>""", "lisicafe",
         "Short videos from Karim Ben Khalifa's Telegram channel Lisicafé, played right on the page, no app or account needed.", back=True)


    # Stats: the site in numbers, worked out in the visitor's browser (assets/stats.js) from
    # build/data/*.json, the Abacus view counters filled by assets/hits.js, and the repo's
    # public history. Nothing stored on GitHub, nothing for Claude to update.
    page("stats", "Stats", f"""<div class="wrap">
<section class="rnd-banner st-banner"><p class="eyebrow">Ben Khalifa's · Live</p>
<h1><span{tr("Stats", "Statistiques", "إحصائيات")}</span></h1>
<p class="lead">The site in numbers, updated by itself: what's posted today, this month, this year and in all, who visits, what they read most, and what's new on the site.</p></section>
<div id="st-app" translate="no"><p class="st-empty" style="padding:20px">Loading…</p></div>
<noscript><p>The stats need JavaScript.</p></noscript>
</div>
<script src="/assets/stats.js?v={STATS_V}" defer></script>""", "stats",
         "Ben Khalifa's in numbers: caricatures, arts and articles posted, views, visitors, most viewed pages and innovations, live.", back=True)


    # Teaching: online lessons by video call. Requests go to Karim by email (assets/teaching.js,
    # FormSubmit); nothing is stored here.
    page("teaching", "Teaching", f"""<div class="wrap narrow">
{page_head_open("teaching")}<p class="eyebrow">Karim Ben Khalifa · Online lessons</p>
<h1>Teaching</h1>
<p class="lead">I'm an architect, and I've used these programs every day for years, in Paris and now in Tunisia. I teach them online, one to one, by video call.</p></div></header>
<h2>What I teach</h2>
<ul class="tc-list">
<li><b>Revit</b>: modelling a building in BIM, views, sheets and schedules.</li>
<li><b>SketchUp</b>: quick 3D models, from a floor plan to a presentable volume.</li>
<li><b>AutoCAD</b>: clean 2D drawings, layers, dimensions, printing to scale.</li>
<li><b>Photoshop</b>: retouching, photomontage, presentation boards and graphics.</li>
</ul>
<h2>How it works</h2>
<p>Lessons happen only online, by video call (Google Meet, Zoom or WhatsApp video), with your screen shared so we work on your own files. Beginner or already comfortable, we start from where you are.</p>
<p>Fill in the form below first. I read every request and reply by email with possible times and the rate.</p>
<h2 id="request">Ask for lessons</h2>
<form id="tc-form" class="talk-box sh-form tc-form" autocomplete="on" novalidate>
<input class="hp" type="text" id="tc-website" tabindex="-1" aria-hidden="true" autocomplete="off">
<input class="hp" type="text" name="_honey" tabindex="-1" aria-hidden="true" autocomplete="off">
<div class="sh-row">
<div><label for="tc-first">First name *</label><input id="tc-first" type="text" maxlength="40" required autocomplete="given-name" translate="no"></div>
<div><label for="tc-last">Last name *</label><input id="tc-last" type="text" maxlength="40" required autocomplete="family-name" translate="no"></div>
</div>
<label for="tc-email">Email *</label>
<input id="tc-email" type="email" maxlength="100" required autocomplete="email" translate="no">
<label for="tc-phone">Phone number *</label>
<input id="tc-phone" type="tel" maxlength="22" required autocomplete="tel" placeholder="+216 …" translate="no">
<fieldset class="tc-soft"><legend>Which software? *</legend>
<label><input type="checkbox" name="soft" value="Revit"> Revit</label>
<label><input type="checkbox" name="soft" value="SketchUp"> SketchUp</label>
<label><input type="checkbox" name="soft" value="AutoCAD"> AutoCAD</label>
<label><input type="checkbox" name="soft" value="Photoshop"> Photoshop</label>
</fieldset>
<label for="tc-level">Your level</label>
<select id="tc-level"><option>Beginner</option><option>Some basics</option><option>Comfortable, want to go further</option></select>
<label for="tc-note">Anything to add? <span class="tc-opt">(optional, no links)</span></label>
<textarea id="tc-note" maxlength="600" rows="4" placeholder="Your goal, a project, when you're free…"></textarea>
<div id="tc-count" class="tc-count">0 / 600</div>
<label for="tc-check">Anti-robot check: how much is <span id="tc-sum" translate="no">…</span>? *</label>
<input id="tc-check" type="text" inputmode="numeric" maxlength="3" required autocomplete="off">
<label class="talk-agree"><input type="checkbox" id="tc-agree"> I have read the notice below.</label>
<button class="main" id="tc-send" type="submit">Send my request</button>
<p class="talk-msg" id="tc-msg" role="alert"></p>
</form>
<div id="tc-done" class="talk-box" hidden><p>Thank you <b></b>, your request has been sent. I'll reply by email, usually within two days. Remember to check your spam folder.</p></div>
<p class="talk-legal"><b>Notice.</b> Nothing is stored on this site. Your name, email, phone number and message are sent by email to Karim Ben Khalifa only,
through <a href="https://formsubmit.co" target="_blank" rel="noopener">FormSubmit</a>, to answer your request, and are never shared or used for anything else.
You can ask for them to be deleted by replying to my email. To keep spam and scams out, there's an anti-robot check, links aren't accepted in the message,
and each browser can send two requests a day at most. I will never ask you for a password or a code.</p>
</div>
<script src="/assets/teaching.js?v={TEACH_V}" defer></script>""", "teaching",
         "Online lessons by video call with Karim Ben Khalifa, architect: Revit, SketchUp, AutoCAD and Photoshop.", back=True)


    # Talk now (chat with an AI through Puter.js: no keys, no server, nothing stored here).
    # Karim gets one email per conversation, with a summary written by the AI (assets/talk.js).
    page("talk-now", "Talk now", f"""<div class="wrap narrow">
{page_head_open("talk-now")}<p class="eyebrow">Free AI chat</p>
<h1>Talk now</h1>
<p class="lead">Chat for free with an AI, about anything, no taboo. Each new conversation, a different AI answers: Mistral, Llama, DeepSeek, Qwen, Gemma and more. Type, tap 📎 to add images or files (photos, PDF, Word, text), tap 🎤 to speak, or tap 📞 Live for a spoken conversation. Answers are read out loud (🔊 to mute).</p></div></header>
<section id="gate" class="talk-box">
<p>To keep bots and spam out, you sign in with a free <a href="https://puter.com" target="_blank" rel="noopener">Puter</a> account first. It opens in a small window and takes a few seconds. Already signed in? The chat opens by itself. If Puter is out of order, you can chat without it.</p>
<button class="main" id="signin" type="button">Loading…</button>
<p class="talk-msg" id="gate-msg" role="alert"></p>
<p class="talk-small">Adults only. By starting, you accept the notice below and confirm you are at least 18.</p>
</section>
<section id="chat" class="talk-box">
<div class="talk-bar"><span id="who">AI: <b>…</b></span><span class="talk-tools"><button id="live" type="button">📞 Live</button><button id="voice" type="button" aria-pressed="true">🔊</button><select id="voicename" aria-label="Voice of the AI"><option value="marin">Marin</option><option value="cedar">Cedar</option><option value="coral">Coral</option><option value="onyx">Onyx</option><option value="device">Device voice</option></select><button id="newchat" type="button">New chat</button></span></div>
<div id="livebar" class="talk-live" hidden><span id="livestate">🎙️ Listening…</span><button id="livestop" type="button">End</button></div>
<div id="log" aria-live="polite" translate="no"></div>
<form id="form" class="talk-form" autocomplete="off">
<input class="hp" type="text" id="website" tabindex="-1" aria-hidden="true">
<textarea id="input" maxlength="800" placeholder="Write your message…" aria-label="Message" translate="no"></textarea>
<input type="file" id="files" multiple hidden accept="image/*,.pdf,.docx,.txt,.md,.csv,.tsv,.json,.xml,.html,.htm,.css,.js,.py,.java,.c,.cpp,.php,.sql,.log,.srt,.rtf">
<button id="attach" type="button" aria-label="Add images or files">📎</button>
<button id="mic" type="button" aria-label="Speak your message">🎤</button>
<button class="main" id="send" type="submit">Send</button>
</form>
<div id="tray" class="talk-tray" hidden></div>
<div id="count">0 / 800</div>
</section>
<p class="talk-legal"><b>Notice.</b> For adults (18+): the AI is told to talk about anything, without taboo, so answers may be blunt, crude or shocking. Answers are written by AI and can be wrong; don't rely on them for medical, legal or money decisions. Answers are read aloud with OpenAI voices through Puter (or your device's voice). When you use 🎤 or Live, your voice is recorded in your browser and sent to OVHcloud (or Puter) only to write it down; nothing is kept on this site. Images and files you add with 📎 (up to 4 per message, 15 MB each) are read in your browser and sent only to the AI that answers; nothing is kept on this site, and the site owner's email only lists their names.
Nothing is stored on this site, but the site owner receives one email per conversation with a short summary of it, written by AI,
through <a href="https://formsubmit.co" target="_blank" rel="noopener">FormSubmit</a>. Your Puter username is not sent.
To prevent abuse, there are limits per message, per conversation and per day. Messages are answered by open AIs hosted in Europe by <a href="https://www.ovhcloud.com/en/public-cloud/ai-endpoints/" target="_blank" rel="noopener">OVHcloud AI Endpoints</a>, free and without account, limited to 2 messages a minute per AI. If one is busy, another takes over by itself, in the middle of the conversation if needed; as a last resort, AIs through <a href="https://puter.com" target="_blank" rel="noopener">Puter</a>
(<a href="https://puter.com/terms" target="_blank" rel="noopener">Puter terms</a>, <a href="https://puter.com/privacy" target="_blank" rel="noopener">Puter privacy</a>), on your own Puter account allowance, or the AI built into your browser.
Please don't share personal details (ID numbers, bank details, passwords, addresses).</p>
</div>
<script src="https://js.puter.com/v2/"></script>
<script src="/assets/talk.js?v={TALK_V}" defer></script>""", "talk-now", "Chat for free with an AI on Karim Ben Khalifa's site. A different AI answers each new conversation.", back=True)

    # Shopping: searches Tunisian online shops from the visitor's browser (assets/shopping.js),
    # through Puter.js. No server, no AI, nothing stored here; Karim gets one email per search.
    page("shopping", "Shopping", f"""<div class="wrap narrow">
{page_head_open("shopping")}<p class="eyebrow">Shopping · Tunisia</p>
<h1>Shopping</h1>
<p class="lead">Search Jumia, Mytek, Tunisianet, SpaceNet and Wiki at once. The platform with the best results comes first, with names, prices, pictures and links.</p></div></header>
<section id="gate" class="talk-box">
<p>To keep bots and spam out, you sign in with a free <a href="https://puter.com" target="_blank" rel="noopener">Puter</a> account first. It opens in a small window and takes a few seconds.</p>
<label class="talk-agree"><input type="checkbox" id="agree"> I have read the notice below.</label>
<button class="main" id="signin" disabled>Sign in and start</button>
<p class="talk-msg" id="gate-msg" role="alert"></p>
</section>
<form id="sh-form" class="talk-box sh-form" autocomplete="off" hidden>
<input class="hp" type="text" id="website" tabindex="-1" aria-hidden="true">
<label for="q">What are you looking for?</label>
<input id="q" type="search" maxlength="80" required placeholder="e.g. iPhone 15, Samsung A55, laptop i5…" translate="no">
<div class="sh-row">
<div><label for="budget">Max budget (DT)</label><input id="budget" type="text" inputmode="decimal" maxlength="10" placeholder="Optional"></div>
<div><label for="name">Your name</label><input id="name" type="text" maxlength="60" placeholder="Optional"></div>
</div>
<button class="main" id="go" type="submit">Search</button>
<p class="talk-msg" id="form-msg" role="alert"></p>
</form>
<div id="sh-results" aria-live="polite"></div>
<dialog id="sh-preview" class="sh-preview">
<button type="button" id="pv-close" aria-label="Close">✕</button>
<img id="pv-img" alt="" referrerpolicy="no-referrer">
<p id="pv-shop" class="sh-shop"></p>
<h3 id="pv-name" translate="no"></h3>
<p id="pv-price" class="sh-price"></p>
<a id="pv-link" class="btn" target="_blank" rel="noopener noreferrer nofollow"></a>
<p id="pv-url" class="sh-url"></p>
</dialog>
<p class="talk-legal"><b>Notice.</b> Prices and stock come from the shops' own pages at the moment you search; always check them on the shop before buying.
This site sells nothing and isn't linked to these shops. Nothing is stored on this site, but the site owner receives an email with each search
and its results (and your name if you give it) through <a href="https://formsubmit.co" target="_blank" rel="noopener">FormSubmit</a>. Your Puter username is not sent.
To prevent abuse, there are limits per search and per day. Shop pages are read through <a href="https://puter.com" target="_blank" rel="noopener">Puter</a>
(<a href="https://puter.com/terms" target="_blank" rel="noopener">terms</a>, <a href="https://puter.com/privacy" target="_blank" rel="noopener">privacy</a>), from your own Puter account allowance.
Content is in English; the EN / FR / عربي buttons at the top translate the page.</p>
</div>
<script src="https://js.puter.com/v2/"></script>
<script src="/assets/shopping.js?v={SHOP_V}" defer></script>""", "shopping",
         "Search Tunisian online shops (Jumia, Mytek, Tunisianet, SpaceNet, Wiki) at once: best platform first, with prices, pictures and links.", back=True)

    def mail_button(who, label, subject):
        user, domain = CONTACT[who]
        return f"""<p class="mail-wrap"><a class="btn mail" href="#{who}" data-u="{user}" data-d="{domain}" data-s="{e(subject)}">{label}</a></p>
<p class="mail-shown" hidden></p>"""

    # Web design
    page("web-design", "Web Design", f"""<div class="wrap narrow">
{page_head_open("web-design")}<p class="eyebrow">Mehdi Ben Khalifa</p>
<h1>Web Design</h1>
<p class="lead">Mehdi Ben Khalifa builds websites from scratch, designed around what you need to show and the people you want to reach.</p></div></header>
<h2>Website creation</h2>
<p>From the first sketch to the site going live: structure, design, pages and content, all set up so it works well on a phone as on a computer.</p>
<h2>Recent work</h2>
<p><a href="https://kbkarchitecture.com" target="_blank" rel="noopener">KBK Architecture</a>, an architecture practice in Bizerte, Tunisia. Mehdi designed and built the site.</p>
<h2 id="mehdi">Contact Mehdi</h2>
<p>Need a new website? Tell Mehdi a bit about your project.</p>
{mail_button("mehdi", "Email Mehdi", "Website project (benkhalifa.tn)")}
</div>""", "web-design", "Mehdi Ben Khalifa builds websites from scratch.", back=True)

    # About
    page("about", "About", f"""<div class="wrap narrow">
{page_head("about", """<p class="eyebrow">Karim Ben Khalifa</p>
<h1>About</h1>
<p class="lead">The person behind the ideas for the images and articles on this site.</p>""")}
<h2>Karim</h2>
<p>I'm Karim Ben Khalifa, an architect. I worked in Paris until 2023, then opened my own practice, <a href="https://kbkarchitecture.com" target="_blank" rel="noopener">KBK Architecture</a>, in Bizerte, Tunisia.</p>
<p>This site isn't about architecture, though. It's where I put my arts and caricatures and write about whatever I feel like writing about.</p>
<p>All the images on this site, caricatures and art alike, are generated by AI. The ideas behind them are mine.</p>
<p>The one exception is <a href="/arts/inspirations/">Inspirations</a>: images by other people that I found online and like to keep close. They are not mine, and their rights stay with their authors.</p>
<p class="small"{tr("Weather of the home page picture: Open-Meteo, MET Norway (CC BY 4.0). Your exact place comes from your device, only if you allow it, and its name from OpenStreetMap or BigDataCloud; otherwise the weather follows your internet address. The fall from space uses satellite pictures by Esri, Vantor and Earthstar Geographics, which receive the area shown. This site does not keep any of it.", "Météo du tableau de l'accueil : Open-Meteo, MET Norway (CC BY 4.0). Votre position exacte vient de votre appareil, seulement si vous l'autorisez, et son nom d'OpenStreetMap ou de BigDataCloud ; sinon la météo suit votre adresse internet. La descente depuis l'espace utilise les images satellite d'Esri, Vantor et Earthstar Geographics, qui reçoivent la zone affichée. Ce site n'en garde rien.", "طقس لوحة الصفحة الرئيسية: Open-Meteo, MET Norway (CC BY 4.0). يأتي موقعك الدقيق من جهازك فقط إذا سمحت بذلك، واسمه من OpenStreetMap أو BigDataCloud، وإلا يتبع الطقس عنوان الإنترنت الخاص بك. ويستخدم الهبوط من الفضاء صور الأقمار الصناعية من Esri وVantor وEarthstar Geographics، التي تتلقى المنطقة المعروضة. ولا يحتفظ هذا الموقع بأي من ذلك.")}</p>
</div>""", "about")

    # Contact
    page("contact", "Contact", f"""<div class="wrap narrow">
{page_head_open("contact")}<h1>Contact</h1>
<p class="lead">Write to Karim.</p></div></header>
<h2 id="karim">Arts, caricatures and articles</h2>
<p>A question about an image, something you read in the articles, or anything else.</p>
{mail_button("karim", "Email Karim", "Hello Karim (benkhalifa.tn)")}
<p class="small">Tapping a button opens your mail app with a new message ready to write.</p>
</div>""", "contact")

    # 404
    page("404tmp", "Page not found", """<div class="wrap narrow">
<h1>Page not found</h1>
<p class="lead">This page doesn't exist, or it moved.</p>
<div class="btns"><a class="btn" href="/">Back home</a></div>
</div>""")
    os.replace(os.path.join(ROOT, "404tmp", "index.html"), os.path.join(ROOT, "404.html"))
    os.rmdir(os.path.join(ROOT, "404tmp"))
    print("Site built.")


if __name__ == "__main__":
    main()
