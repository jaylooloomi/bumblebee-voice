"""Run anywhere. Set BEE_TEST_MODELS=1 for real Whisper and llama.cpp inference."""
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from server.studio import Studio, assets


class QuietStudio(Studio):
    def log_message(self, *args):
        pass


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), QuietStudio)
        cls.thread = Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()

    def request(self, method, url, status, body=None, **headers):
        connection = HTTPConnection(*self.server.server_address, timeout=180)
        try:
            connection.request(method, url, body, headers)
            response = connection.getresponse()
            self.assertEqual(response.status, status, url)
            return response.read()
        finally:
            connection.close()

    def test_range(self):
        url = '/assets/audio/demos/demo.wav'
        data = self.request('GET', url, 200)
        self.assertEqual(self.request('GET', url, 206, Range='bytes=2-9'), data[2:10])
        self.assertEqual(self.request('GET', '/demo.wav', 206, Range='bytes=-4'), data[-4:])
        self.request('GET', url, 416, Range='bytes=999999999-')

    def post(self, url, status, body, **extra):
        headers = {'Host': 'localhost:8000', 'Origin': 'http://localhost:8000',
                   'Content-Type': 'audio/wav' if url == '/words' else 'application/json'}
        return self.request('POST', url, status, body, **{**headers, **extra})

    def test_public_assets(self):
        for url in assets:
            with self.subTest(url=url):
                self.assertEqual(self.request('HEAD', '/' + url + '?v=1', 200), b'')
        for url in ('/', '/fusion/', '/studio.html', '/preview/'):
            self.assertIn(b'Bumblebee Voice', self.request('GET', url, 200))
        routes = json.loads((ROOT / 'scripts/paths.json').read_text())
        canonical = self.request('GET', '/' + routes['sample.wav'], 200)
        self.assertEqual(self.request('GET', '/sample.wav', 200), canonical)
        self.assertEqual(canonical[:4], b'RIFF')

    def test_server_files_are_private(self):
        for url in ('/.git/config', '/server/studio.py', '/scripts/paths.json',
                    '/requirements.txt', '/server/', '/../studio.py', '/%2e%2e/studio.py'):
            self.request('GET', url, 404)

    def test_api_boundaries(self):
        for endpoint in ('/suggest', '/words'):
            self.post(endpoint, 403, b'{}', Origin='https://example.com')
            self.post(endpoint, 403, b'{}', Host='example.com', Origin='http://example.com')
            self.post(endpoint, 403, b'{}', **{'Content-Type': 'text/plain'})
            self.post(endpoint, 413, b'')
        self.post('/unknown', 403, b'{}')
        self.post('/suggest', 400, b'{}')
        self.post('/suggest', 413, b'x' * 32001)

    @unittest.skipUnless(os.getenv('BEE_TEST_MODELS') == '1', 'optional model integration')
    def test_models(self):
        wav = self.request('GET', '/sample.wav', 200)
        transcript = json.loads(self.post('/words', 200, wav, Language='en'))
        self.assertTrue(transcript['words'])
        self.assertEqual(transcript['language'], 'en')
        for task in ('rewrite', 'reply'):
            payload = {'task': task, 'text': 'Are you ready?', 'vocabulary': ['Ready', 'Yes']}
            answer = json.loads(self.post('/suggest', 200, json.dumps(payload)))
            self.assertTrue(answer['text'].strip())


if __name__ == '__main__':
    unittest.main()
