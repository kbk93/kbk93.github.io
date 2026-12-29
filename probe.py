import json,urllib.request,urllib.error,time,re
from concurrent.futures import ThreadPoolExecutor
O={"Origin":"https://benkhalifa.tn","Content-Type":"application/json","User-Agent":"Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36"}
def rq(u,b=None,m=None,t=150,h={}):
    s=time.time()
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=json.dumps(b).encode() if b else None,headers={**O,**h},method=m),timeout=t); c=r.status
    except urllib.error.HTTPError as e: r=e;c=e.code
    except Exception as e: return 0,{},repr(e),time.time()-s
    try:d=r.read().decode('utf8','replace')
    except Exception as e:d=repr(e)
    return c,dict((k.lower(),v) for k,v in r.headers.items()),d,time.time()-s
LIT='You retell the novel "The Great Gatsby" by F. Scott Fitzgerald (1925) to a 16-year-old as a detailed, flowing story, in French. It has 9 chapters. Write only chapter 1: every event, in order, faithful, simple words, 600 to 900 words, paragraphs only, no title, no markdown.'
AR='You retell the book "Candide" by Voltaire (1759) to a 16-year-old as a detailed, flowing story, in simple, beautiful Modern Standard Arabic. Write only chapters 1 to 6: faithful, simple words, 600 to 900 words, paragraphs only, no title, no markdown.'
PAD='\n\nReminder:\n'+('Nick Carraway moves to West Egg and visits his cousin Daisy, her husband Tom and Jordan Baker. ')*120
def pre(u):
    c,h,d,t=rq(u,m="OPTIONS",h={"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type"})
    print("PREFLIGHT",u,c,{k:v for k,v in h.items() if k.startswith("access-control")})
def chat(u,m,p,extra={},n=0,show=500):
    c,h,d,t=rq(u,{"model":m,"messages":[{"role":"user","content":p}],"max_tokens":4000,**extra})
    try:
        j=json.loads(d);ch=j["choices"][0];x=ch["message"].get("content") or "";info=(len(x),ch.get("finish_reason"),j.get("model"))
    except Exception: x=d;info="ERR"
    print(f"\n### {u.split('/')[2]} {m} in={len(p)} -> {c} {t:.0f}s {info} cors={h.get('access-control-allow-origin')}\n",x[:show].replace("\n"," / "),"\n ...",x[-200:].replace("\n"," / "))

K="https://api.kilo.ai/api/gateway/chat/completions";V="https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions"
def G(u):
    r=json.loads(rq(u)[2]);return r["data"]
def quran(n,a,b,lang):
    ar=G(f"https://api.alquran.cloud/v1/surah/{n}/quran-uthmani")["ayahs"][a-1:b];tf=G(f"https://api.alquran.cloud/v1/surah/{n}/ar.muyassar")["ayahs"][a-1:b]
    return (f"Tell these ayat of the Quran (surah {n}, {a} to {b}) to a 16-year-old as ONE flowing story in {lang}: simple words, short sentences, warm and always respectful. "
    "Never go aya by aya, no aya numbers. Every idea must be there. Use ONLY what Tafsir al-Muyassar below says: no added hadith, name, date or detail. 300 to 600 words, paragraphs only, no title, no markdown. In French or English write Allah, never another name.\n\n"
    +"\n\n".join(f"{x['numberInSurah']}. {x['text']}\nTafsir: {y['text']}" for x,y in zip(ar,tf)))
QF=quran(18,9,20,"French");QA=quran(12,4,18,"simple, beautiful Modern Standard Arabic")
print("quran lens",len(QF),len(QA))
def ovh(m):
    offs=[{"reasoning_effort":"none"},{"chat_template_kwargs":{"enable_thinking":False}}]
    if re.search("Mistral|Llama",m): offs=[{}]
    good={}
    for o in offs:
        good=o; print(m,o); chat(V,m,LIT,o,show=350); time.sleep(40)
    for p in (LIT+PAD[:1000],QF): chat(V,m,p,offs[-1] if len(offs)==1 else offs[0],show=1200 if p is QF else 200); time.sleep(40)
def kilo(m):
    for p,o in ((QF,{"reasoning":{"enabled":False}}),(QA,{"reasoning":{"enabled":False}}),(LIT+PAD,{"reasoning":{"effort":"low"}}),(QA,{"reasoning":{"effort":"low"}}),(AR,{"reasoning":{"enabled":False}})):
        print(m,o);chat(K,m,p,o,show=1500 if p in(QF,QA) else 500); time.sleep(3)
with ThreadPoolExecutor(16) as ex:
    for m in ["DeepSeek-V4.1-Flash-1017","Qwen3.5-397B-A17B","Qwen3.8-27B","gemma-4-26b-a4b","Mistral-Small-3.2-24B-Instruct-2506","Meta-Llama-3_3-70B-Instruct","qwen3.6-35b-a3b"]: ex.submit(ovh,m)
    for m in ["reflection/beam-contributor","particle-ai/particle-1:free","prime-intellect/intellect-4:free","kilo-auto/free","openrouter/free","nvidia/nemotron-3.5-super-vl:free"]: ex.submit(kilo,m)
