"""Check staged Pages URLs, dependencies and legacy audio without touching the release."""
import argparse
import hashlib
import re
import wave
from pathlib import Path
from urllib.parse import urlsplit
from publish import ROOT, PATHS, WEB

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def verify(site, previous=None):
    site = site.resolve()
    canonical = set(PATHS.values())
    assert canonical == {p.relative_to(WEB).as_posix() for p in WEB.rglob('*') if p.is_file()}
    files = {p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file()}
    assert files == canonical | set(PATHS) | {'.nojekyll'}
    for old, target in PATHS.items():
        assert digest(site/old) == digest(site/target) == digest(WEB/target), old
    if previous:
        for src in previous.rglob('*'):
            if not src.is_file() or '.git' in src.parts:
                continue
            dst = site/src.relative_to(previous)
            assert dst.is_file(), src
            if src.suffix not in {'.html','.css','.js'}:
                assert digest(src) == digest(dst), src
    for name in canonical:
        f = site/name
        if f.suffix == '.wav':
            with wave.open(str(f)) as audio:
                assert audio.getnframes() and audio.getframerate(), name
            continue
        if f.suffix not in {'.css','.html','.js'}:
            continue
        text = f.read_text()
        base = site if '<base href="../">' in text else f.parent
        if f.suffix == '.html':
            refs = re.findall(r'(?:src|href)="([^"]+)"',text)
        elif f.suffix == '.css':
            refs = re.findall(r'url\(["\x27]?([^"\x27)]+)',text)
        else:
            refs = re.findall(r"^import ['\"]([^'\"]+)",text,re.M)
        for ref in refs:
            u = urlsplit(ref)
            if u.scheme or not u.path or u.path == '../':
                continue
            path = (base/u.path).resolve()
            if path.is_dir():
                path /= 'index.html'
            assert path.is_relative_to(site) and path.is_file(), (name,ref)
    for doc in [ROOT/'README.md',*(ROOT/'docs').rglob('*.md')]:
        for ref in re.findall(r'\]\(([^)]+)\)',doc.read_text()):
            u=urlsplit(ref)
            if not u.scheme and u.path:
                assert (doc.parent/u.path).exists(), (doc,ref)
    print('PASS',len(canonical),'canonical assets,',len(files),'published files,',
          sum(n.endswith('.wav') for n in canonical),'WAVs')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('site',type=Path)
    parser.add_argument('--previous',type=Path)
    args = parser.parse_args()
    verify(args.site,args.previous)
