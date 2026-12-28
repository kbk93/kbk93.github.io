import base64, io, json, urllib.request, urllib.error, time
from PIL import Image
RAW="https://raw.githubusercontent.com/kbk93/kbk93.github.io/main"; OVH="https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions"
SEE="Read this cartoon for someone who can't see it. First the exact words of its title and speech bubbles, then who is there and what happens, plainly. 60 words at most. Ignore blank faces and the purple logo."
W="""You write dry museum-style labels for cartoons. The reader already sees the cartoon, so never describe it or repeat its words. Say something true and wry about the everyday habit behind it, then end on a deadpan remark. English, 2 or 3 short sentences, 35 to 50 words. No exclamation marks, dashes, moral, invented facts or real names. Respect religion.
Example, for a man facing a spam e-mail: "One click to subscribe, an essay to leave. Writing back only proves the address works. The unsubscribe button exists. Hiding it is the business model."
Cartoon: %s
Its author's caption: %s
Answer with the label only."""
g=json.load(urllib.request.urlopen(RAW+"/build/data/galleries.json"))
def post(b):
    r=urllib.request.Request(OVH,json.dumps(b).encode(),{"Content-Type":"application/json"})
    try:
        m=json.load(urllib.request.urlopen(r,timeout=150))["choices"][0]["message"]; return m.get("content") or str(m)[:300]
    except urllib.error.HTTPError as e: return (e.code,e.read()[:160])
    except Exception as e: return repr(e)[:200]
pics=[(g['it']['items'][1],"Qwen2.5-VL-72B-Instruct"),(g['work']['items'][2],"Mistral-Small-3.2-24B-Instruct-2506"),(g['misc']['items'][9],"qwen3-vl-30b-a3b")]
for k,(it,v) in enumerate(pics):
    im=Image.open(io.BytesIO(urllib.request.urlopen(RAW+it['src']).read())).convert('RGB'); im.thumbnail((1024,1024)); b=io.BytesIO(); im.save(b,'JPEG',quality=88)
    d=post({"model":v,"max_tokens":300,"messages":[{"role":"user","content":[{"type":"text","text":SEE},{"type":"image_url","image_url":{"url":"data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()}}]}]})
    print('=====',it['src'],v,d,flush=True)
    if not isinstance(d,str): continue
    p=W%(" ".join(d.split())[:330],(it.get('caption') or 'none')[:60]); print('len',len(p))
    for x in ["DeepSeek-V4.1-Flash-1017","gpt-oss-120b","Meta-Llama-3_3-70B-Instruct","Qwen3.5-397B-A17B","Qwen3.8-27B"]:
        t=time.time(); r=post({"model":x,"messages":[{"role":"user","content":p}],"max_tokens":4000,"temperature":0.8}); print('OVH',x,round(time.time()-t),str(r).replace('\n',' '),flush=True)
    time.sleep(70)
