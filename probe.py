import os,time,mimetypes,sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
R=os.getcwd()
def serve(block):
    def f(r):
        u=r.request.url
        if u.startswith("https://benkhalifa.tn/"):
            p=R+u[21:].split("?")[0].split("#")[0]
            if p.endswith("/"): p+="index.html"
            if os.path.isfile(p): return r.fulfill(path=p,content_type=mimetypes.guess_type(p)[0] or "text/plain")
            return r.fulfill(status=404,body="")
        if any(b in u for b in block): return r.abort()
        r.continue_()
    return f
J=[("lit FR gatsby","/literature/american/fitzgerald/the-great-gatsby/","fr",".qs-ask .btn",[],3),
("lit AR haifa","/literature/arabic/kanafani/returning-to-haifa/","ar",".qs-ask .btn",[],1),
("lit AR ulloa","/literature/spanish/pardo-bazan/the-house-of-ulloa/","ar",".qs-ask .btn",[],1),
("lit EN candide, no kilo","/literature/french/voltaire/candide/","en",".qs-ask .btn",["kilo.ai"],1),
("lit AR crime, no kilo","/literature/russian/dostoevsky/crime-and-punishment/","ar",".qs-ask .btn",["kilo.ai"],1),
("quran FR 18","/alhamdulillah/quran-story/#18","fr",".qs-ask .btn",[],1),
("quran AR 12","/alhamdulillah/quran-story/#12","ar",".qs-ask .btn",[],2),
("quran EN 105 whole","/alhamdulillah/quran-story/#105","en",".qs-ask .btn",[],1),
("quran FR 105, no AI","/alhamdulillah/quran-story/#105","fr",".qs-ask .btn",["kilo.ai"],1),
("tafsir FR","/alhamdulillah/tafsir/#2:255","fr","TF",[],1)]
def run(j):
    n,u,l,sel,block,parts=j; out=[f"\n================ {n}"]
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome"); c=b.new_context(viewport={"width":412,"height":900}); c.add_init_script(f"localStorage.setItem('kbk-lang','{l}')"); c.route("**/*",serve(block))
        g=c.new_page(); t0=time.time()
        g.on("console",lambda m:"[free-ai]" in m.text and out.append(f"  {time.time()-t0:.0f}s {m.text}")); g.on("pageerror",lambda e:out.append("PAGEERROR "+str(e)))
        try:
            g.goto("https://benkhalifa.tn"+u,wait_until="domcontentloaded")
            if sel=="TF":
                g.wait_for_selector(".tf-aya.open",timeout=30000); g.wait_for_timeout(2000)
                tabs=g.locator(".tf-aya.open button"); out.append(str(tabs.all_inner_texts()))
                tabs.filter(has_text="IA").first.click(); g.locator(".tf-ai-go").click()
                g.wait_for_function("(()=>{const x=document.querySelector('.tf-aya.open .tf-ai-go');return x&&!x.disabled})()",timeout=200000); out.append(g.locator(".tf-ai-go + .tf-text").inner_text())
            else:
                g.wait_for_selector(sel,timeout=30000); g.locator(sel).first.click()
                for k in range(1,parts+1):
                    g.wait_for_function(f"document.querySelectorAll('.qs-part').length>={k}||(document.querySelector('.qs-foot .qs-go')&&1)",timeout=260000)
                    out.append(f"  part {k} at {time.time()-t0:.0f}s")
                    g.evaluate("window.scrollTo(0,document.body.scrollHeight)")
                out.append(g.locator(".qs-part").all_inner_texts()[0][:4500] if g.locator(".qs-part").count() else "FAILED "+g.locator(".qs-foot").inner_text())
                if "105" in n and not block:
                    g.wait_for_selector(".qs-points li",timeout=150000); out.append("POINTS "+g.locator(".qs-points").inner_text())
        except Exception as e: out.append("EXC "+repr(e)[:300])
        b.close()
    print("\n".join(out),flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(run,J))
