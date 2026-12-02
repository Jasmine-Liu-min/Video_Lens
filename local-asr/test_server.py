"""Protocol test with fake recognizer; does not download any model."""
import threading, urllib.request, urllib.error, json, os
import server

server.transcribe = lambda path, lang: {'duration':2.0,'language':lang,'segments':[{'start':0,'end':2,'text':'你好'}]} if open(path,'rb').read()==b'test-audio' else None
httpd = server.ThreadingHTTPServer((server.HOST,server.PORT),server.Handler)
t = threading.Thread(target=httpd.serve_forever,daemon=True); t.start()
base = f'http://{server.HOST}:{server.PORT}'
def req(path, data=None, headers=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(base+path,data=data,headers=headers or {}),timeout=5) as r: return r.status,json.load(r)
    except urllib.error.HTTPError as e: return e.code,json.load(e)
try:
    assert req('/health')[1]['service']=='video-lens-local-asr'
    headers={'Content-Type':'application/octet-stream','X-Video-Lens':'local-asr-v1','Origin':'chrome-extension://'+'a'*32}
    code,data=req('/transcribe?ext=.mp3&language=zh',b'test-audio',headers); assert code==200 and data['segments'][0]['text']=='你好'
    assert req('/transcribe?ext=.mp3',b'test-audio',{})[0]==403
    assert req('/transcribe?ext=.mp3',b'test-audio',{**headers,'Origin':'https://example.com'})[0]==403
    assert req('/transcribe?ext=.exe',b'test-audio',headers)[0]==400
    assert req('/health')[1]['state']=='idle'
    print('PASS: local health, media transfer, timestamp schema, origin/header checks, state cleanup')
finally:
    httpd.shutdown(); httpd.server_close()
