"""Loopback-only speech recognition service for Video Lens. No cloud audio upload."""
import json
import os
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

HOST, PORT = '127.0.0.1', 8765
MAX_BYTES = 500_000_000
MODEL_NAME = os.getenv('VIDEO_LENS_MODEL', 'small')
ALLOWED_ORIGIN = os.getenv('VIDEO_LENS_ORIGIN', '').rstrip('/')
CACHE = Path(os.getenv('LOCALAPPDATA') or Path.home() / '.cache') / 'VideoLens' / 'models'
SUFFIXES = {'.mp3','.m4a','.wav','.mp4','.webm','.flac','.ogg','.mpeg','.mpga'}
LOCK = threading.Lock()
MODEL = None
STATE = 'idle'

def transcribe(path, language):
    global MODEL, STATE
    if MODEL is None:
        STATE = 'loading_model'
        print(f'Loading {MODEL_NAME}; first use downloads model weights if needed.', flush=True)
        from faster_whisper import WhisperModel
        MODEL = WhisperModel(MODEL_NAME, device='cpu', compute_type='int8', download_root=str(CACHE))
    STATE = 'transcribing'
    segments, info = MODEL.transcribe(path, language=language or None, vad_filter=True, beam_size=3)
    result = [{'start':s.start,'end':s.end,'text':s.text.strip()} for s in segments if s.text.strip()]
    return {'duration':info.duration, 'language':info.language, 'segments':result}

class Handler(BaseHTTPRequestHandler):
    def allowed_origin(self):
        origin = self.headers.get('Origin','')
        if ALLOWED_ORIGIN: return not origin or origin == ALLOWED_ORIGIN
        return not origin or (origin.startswith('chrome-extension://') and len(origin.removeprefix('chrome-extension://')) == 32 and all(c in 'abcdefghijklmnop' for c in origin.removeprefix('chrome-extension://')))
    def respond(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        origin = self.headers.get('Origin','')
        if origin and self.allowed_origin():
            self.send_header('Access-Control-Allow-Origin',origin)
            self.send_header('Vary','Origin')
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        try: self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError): pass
    def valid_host(self):
        return self.headers.get('Host') == f'{HOST}:{PORT}'
    def do_OPTIONS(self):
        if not self.valid_host() or not self.allowed_origin(): return self.respond(403,{'error':'Origin not allowed'})
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', self.headers.get('Origin','null'))
        self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers','Content-Type, X-Video-Lens')
        if self.headers.get('Access-Control-Request-Private-Network') == 'true': self.send_header('Access-Control-Allow-Private-Network','true')
        self.end_headers()
    def do_GET(self):
        if not self.valid_host() or not self.allowed_origin(): return self.respond(403,{'error':'Origin not allowed'})
        if urlsplit(self.path).path != '/health': return self.respond(404,{'error':'Not found'})
        self.respond(200,{'service':'video-lens-local-asr','version':1,'model':MODEL_NAME,'state':STATE,'model_loaded':MODEL is not None})
    def do_POST(self):
        global STATE
        if not self.valid_host() or not self.allowed_origin() or self.headers.get('X-Video-Lens') != 'local-asr-v1': return self.respond(403,{'error':'Origin/header not allowed'})
        u = urlsplit(self.path)
        if u.path != '/transcribe': return self.respond(404,{'error':'Not found'})
        if self.headers.get('Content-Type') != 'application/octet-stream': return self.respond(415,{'error':'Expected raw media bytes'})
        q = parse_qs(u.query); suffix = q.get('ext',[''])[0].lower(); lang = q.get('language',[''])[0]
        if suffix not in SUFFIXES or lang not in ('','zh','en','ja'): return self.respond(400,{'error':'Unsupported file format or language'})
        try: length = int(self.headers.get('Content-Length','0'))
        except ValueError: length = 0
        if not 0 < length <= MAX_BYTES: return self.respond(413,{'error':'File must be between 1 byte and 500 MB'})
        if not LOCK.acquire(blocking=False): return self.respond(409,{'error':'Another transcription is running'})
        tmp = None
        try:
            STATE = 'receiving'; self.connection.settimeout(120)
            with tempfile.NamedTemporaryFile(suffix=suffix,delete=False) as f:
                tmp = f.name; remaining = length
                while remaining:
                    block = self.rfile.read(min(1024*1024,remaining))
                    if not block: raise ValueError('Incomplete file upload')
                    f.write(block); remaining -= len(block)
            data = transcribe(tmp,lang)
            if not data['segments']: self.respond(422,{'error':'No speech detected'})
            else: self.respond(200,data)
        except Exception as exc:
            print(f'Transcription error: {exc}',flush=True)
            self.respond(500,{'error':str(exc)[:600]})
        finally:
            if tmp:
                try: os.unlink(tmp)
                except OSError: pass
            STATE = 'idle'; LOCK.release()

def main():
    server = ThreadingHTTPServer((HOST,PORT),Handler)
    print(f'Video Lens local ASR ready: http://{HOST}:{PORT}/health',flush=True)
    print(f'Model: {MODEL_NAME} (CPU int8). First transcription may download model weights.',flush=True)
    print('Keep this window open while using the extension. Ctrl+C to stop.',flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()

if __name__ == '__main__': main()
