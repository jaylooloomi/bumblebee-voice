"""Serve the previous Pages release, then the new site on the same origin."""
import sys
from pathlib import Path
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

old=Path(sys.argv[1]).resolve()
new=Path(__file__).resolve().parents[2]/'web'
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=old)) as server,sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    t=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']).new_page()
    t.set_default_timeout(45000)
    url=f'http://127.0.0.1:{server.server_port}/studio.html'
    t.goto(url+'#tracks')
    t.click('#recordMix')
    t.wait_for_function('recording')
    t.click('#tracks a[href="#sample"]')
    t.click('#tryDJ')
    t.wait_for_function('channels[0].power>0')
    t.wait_for_timeout(700)
    t.click('#recordMix')
    t.wait_for_function("takeStatus.textContent.includes('已儲存')")
    t.click('#tracks a[href="#sample"]')
    t.once('dialog',lambda d:d.accept('Upgrade'))
    t.click('#renameTake')
    t.wait_for_function("takeList.selectedOptions[0].text==='Upgrade'")
    snapshot="""async()=>{await Promise.all([libraryReady,takesLoaded]); return [Array.from(catalog.keys()),JSON.parse(JSON.stringify(timeline)),Array.from(takes.keys()),Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await (await fetch(takeSave.href)).arrayBuffer())))]}"""
    before=t.evaluate(snapshot)
    assert all(before)
    t.goto(url+'#talk')
    t.fill('#rules','你好=歡迎回來')
    t.fill('#question','你好')
    t.click('#ask')
    t.wait_for_selector('#log p')
    server.RequestHandlerClass=partial(SimpleHTTPRequestHandler,directory=new)
    t.goto(url+'?new#talk')
    t.wait_for_selector('#log p')
    assert t.input_value('#rules')=='你好=歡迎回來'
    after=t.evaluate(snapshot)
    for a,b in zip(before,after):
        if a!=b:print(len(a),len(b),str(a)[:400],str(b)[:400])
    assert after==before
    t.click('header a[href="#tracks"]')
    t.click('#bounce')
    t.wait_for_function('channels[0].power>0')
    print('PASS same origin: assets, timeline, takes, WAV bytes, chat, rules and playback')
