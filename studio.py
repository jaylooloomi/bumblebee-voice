"""Loopback-only studio with optional on-device transcription."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from io import BytesIO
import json, os, threading, wave

model = None
lock = threading.Lock()
assets = {'index.html','app.js','bee.js','modes.js','studio.js','studio.css','monitor.js','library.js','studio.html','bee.png','demo.wav','sample.wav','tv.wav','walkie.wav','fm.wav','extras.js','live.js','tracks.js','platter.js'}
assets.update({'tw-encore-dry.wav','tw-sample-dry.wav','taiwan.js','zhuyin.json','McBopomofo.txt','speech.js','stations.js','am.wav','orbit.wav','stadium.wav','steel.wav','encore.wav','encore-dry.wav'})

assets.update({'rock.wav', 'auto.wav', 'chief.wav', 'nature.wav', 'hero.wav', 'tower.wav', 'sir.wav', 'cab.wav', 'pilot.wav', 'night.wav', 'ad.wav', 'panic.wav', 'lab.wav', 'sub.wav', 'boss.wav', 'rescue.wav', 'weather.wav', 'rap.wav', 'toon.wav', 'west.wav', 'trailer.wav', 'shop.wav', 'metro.wav', 'market.wav'})

assets.update('tw-'+name for name in list(assets) if name.endswith('.wav') and Path('tw-'+name).is_file())

assets.update('fusion/'+f.name for f in Path(__file__).parent.joinpath('fusion').glob('v2-*.wav'))
assets.update({'airwaves.js','demo-src/am.wav','demo-src/orbit.wav','fusion/exports.js','fusion/stems.js','demo-src/stadium.wav','intent.js','projection.js','performance.js','director.js','cinema.js','fusion/demos.js','studio-i18n.js','roles.js','fusion/i18n.js','classic.html','fusion/index.html','fusion/home.css','fusion/home.js','fusion/taiwan.js',
               'fusion/snap.wav','fusion/sweep.wav','fusion/drift.wav','fusion/tuning.wav','fusion/ranking.csv'})
assets.update({"bee-menu.css","bee-menu.js","layout31.css","meters.css","meters.js","transport31.css","transport31.js","talk.css"})
assets.update('fusion/icons/'+f.name for f in (Path(__file__).parent/'fusion/icons').glob('*.png'))
class Studio(SimpleHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        name = self.path.split('?',1)[0].lstrip('/') or 'index.html'
        if name=='fusion/':name='fusion/index.html'
        if name not in assets:
            return self.send_error(404)
        data = (Path(__file__).parent/name).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(name))
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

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
                from language import suggest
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

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1',8000),Studio).serve_forever()
