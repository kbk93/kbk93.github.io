import base64, io, json, os, urllib.request, urllib.error, time
from PIL import Image
REPO="kbk93/kbk93.github.io"; RAW=f"https://raw.githubusercontent.com/{REPO}/main"
R="""Write the note printed under this caricature on Karim's website, like a dry museum label. English, 2 or 3 short sentences, 150 to 300 characters. State the everyday truth behind the joke, then end on a dry remark. The reader already sees the drawing: don't describe it, don't quote the bubbles, don't explain "the joke". No exclamation marks, dashes, emoji or moral. Invent no facts; name no real person; respect religion. Ignore blank faces and the purple logo.
Tone: "One click to subscribe, an essay to leave. Writing back to a spammer tells him the address works, so politeness earns you more mail. The unsubscribe button exists. Hiding it is the business model."
Karim's caption: %s
Answer with the note only."""
g=json.load(urllib.request.urlopen(RAW+"/build/data/galleries.json"))
pics=[g['it']['items'][1],g['funny']['items'][1],g['architecture']['items'][1]]
def post(u,b,h={}):
    r=urllib.request.Request(u,json.dumps(b).encode(),{"Content-Type":"application/json",**h})
    try: return json.load(urllib.request.urlopen(r,timeout=120))["choices"][0]["message"]
    except urllib.error.HTTPError as e: return (e.code,e.read()[:200])
    except Exception as e: return repr(e)[:200]
for it in pics:
    im=Image.open(io.BytesIO(urllib.request.urlopen(RAW+it['src']).read())).convert('RGB'); im.thumbnail((1024,1024)); b=io.BytesIO(); im.save(b,'JPEG',quality=88)
    p=R%(it.get('caption') or 'none'); print('=====',it['src'],len(p),flush=True)
    m=[{"role":"user","content":[{"type":"text","text":p},{"type":"image_url","image_url":{"url":"data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()}}]}]
    for x in ["openai/gpt-4.1","openai/gpt-4o"]:
        print('GH',x,post("https://models.github.ai/inference/chat/completions",{"model":x,"messages":m,"max_tokens":300},{"Authorization":"Bearer "+os.environ["GITHUB_TOKEN"]}),flush=True)
    for x in ["Mistral-Small-3.2-24B-Instruct-2506","Qwen2.5-VL-72B-Instruct","gemma-4-26b-a4b","qwen3-vl-30b-a3b","Qwen3.5-397B-A17B","Qwen3.8-27B","nemotron3-omni-30b"]:
        t=time.time(); r=post("https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",{"model":x,"messages":m,"max_tokens":3000})
        print('OVH',x,round(time.time()-t),(r.get('content') if isinstance(r,dict) else r),flush=True)
    time.sleep(35)
