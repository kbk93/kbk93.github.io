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
K="https://api.kilo.ai/api/gateway"; K2="https://ai-gateway.kilo.ai/api/v1"
for u in (K,K2):
    pre(u+"/chat/completions")
c,h,d,t=rq(K+"/models"); print("KILO models",c,h.get("access-control-allow-origin"),len(d))
free=[]
try:
    for m in json.loads(d)["data"]:
        p=m.get("pricing",{})
        if m.get("isFree") or m["id"].endswith(":free") or "free" in m["id"] or (str(p.get("prompt"))in("0","0.0","0.0000000") and str(p.get("completion"))in("0","0.0","0.0000000")):
            free.append(m["id"]);print("  ",m["id"],m.get("context_length"),p,m.get("isFree"),(m.get("description")or"")[:120].replace("\n"," "))
except Exception as e: print(repr(e),d[:300])
J=[]
for m in free[:14]: J.append((K+"/chat/completions",m,LIT+PAD))
for m in free[:14]: J.append((K+"/chat/completions",m,AR))
V="https://oai.endpoints.kepler.ai.cloud.ovh.net/v1"
pre(V+"/chat/completions")
c,h,d,t=rq(V+"/models")
ov=[m["id"] for m in json.loads(d)["data"] if (m.get("max_completion_tokens")or 0)>0] if c==200 else []
print("OVH",c,ov)
for m in ov:
    if not re.search("guard|embed|tts|ocr|coder",m,re.I): J.append((V+"/chat/completions",m,LIT)); J.append((V+"/chat/completions",m,AR))
if ov:J.append((V+"/chat/completions",ov[0],LIT+PAD))
for u,m in (("https://text.pollinations.ai/openai","openai-fast"),("https://api.llm7.io/v1/chat/completions","default")):
    pre(u); J.append((u,m,LIT+PAD))
with ThreadPoolExecutor(5) as ex: list(ex.map(lambda j:chat(*j),J))
