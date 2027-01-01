"""Loopback-only studio with optional on-device transcription."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from io import BytesIO
import json, os, re, threading, wave

model = None
lock = threading.Lock()

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'


def public_assets():
    """Resolve canonical files and compatibility URLs without exposing the repo."""
    routes = json.loads((ROOT / 'scripts' / 'paths.json').read_text(encoding='utf-8'))
    files = {}
    for url, target in routes.items():
        path = (WEB / target).resolve()
        if not path.is_relative_to(WEB) or not path.is_file():
            raise ValueError(f'Invalid web asset: {target}')
        files[url] = files[target] = path
    for url, path in list(files.items()):
        if url == 'index.html' or url.endswith('/index.html'):
            files[url[:-len('index.html')]] = path
    return files


assets = public_assets()


class Studio(SimpleHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        name = self.path.split('?', 1)[0].lstrip('/')
        if name not in assets:
            return self.send_error(404)
        path = assets[name]
        size = path.stat().st_size
        start, stop = 0, size
        span = re.fullmatch(r'bytes=([0-9]{0,18})-([0-9]{0,18})', self.headers.get('Range', ''))
        if span and any(span.groups()):
            left, right = span.groups()
            if left:
                start = int(left)
                if right:
                    stop = min(size, int(right) + 1)
            else:
                start = max(0, size - int(right))
            if start >= stop:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.end_headers()
                return
            self.send_response(206)
            self.send_header('Content-Range', f'bytes {start}-{stop-1}/{size}')
        else:
            self.send_response(200)
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Type', self.guess_type(path.name))
        self.send_header('Content-Length', str(stop-start))
        self.end_headers()
        if self.command != 'HEAD':
            with path.open('rb') as stream:
                stream.seek(start)
                while start < stop:
                    chunk = stream.read(min(stop-start, 65536))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    start += len(chunk)

    def do_POST(self):
        global model
        host = self.headers.get('Host')
        if (host not in ('localhost:8000','127.0.0.1:8000') or
            self.headers.get('Origin') != 'http://'+host or self.path not in ('/words','/suggest')
            or self.headers.get('Content-Type') != ('audio/wav' if self.path=='/words' else 'application/json')):
            return self.send_error(403)
        size = self.headers.get('Content-Length','')
        if self.path=='/suggest':
            if not size.isdigit() or not 0<int(size)<=32000:
                return self.send_error(413)
            try:
                from .language import suggest
                payload=json.loads(self.rfile.read(int(size)))
                result=suggest(**payload)
            except (ValueError,TypeError):
                return self.send_error(400)
            except Exception as exc:
                print(type(exc).__name__,str(exc))
                return self.send_error(503)
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'text':result}).encode())
            return
        if not size.isdigit() or not 44 < int(size) <= 53000000:
            return self.send_error(413)
        try:
            audio = BytesIO(self.rfile.read(int(size)))
            with wave.open(audio) as w:
                if w.getparams()[:3] != (1,2,44100):
                    return self.send_error(400)
            audio.seek(0)
            with lock:
                from faster_whisper import WhisperModel
                if model is None:
                    model = WhisperModel(os.getenv('BEE_MODEL','tiny'),device='cpu',compute_type='int8')
                segments, info = model.transcribe(audio,language=self.headers.get('Language') or None,
                    word_timestamps=True,condition_on_previous_text=False)
                words = [dict(label=w.word,start=w.start,end=w.end,confidence=w.probability) for s in segments for w in s.words]
            data = json.dumps(dict(language=info.language,words=words)).encode()
        except Exception as exc:
            print(type(exc).__name__,str(exc))
            return self.send_error(503)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(data)


def main():
    with ThreadingHTTPServer(('127.0.0.1', 8000), Studio) as server:
        server.serve_forever()
