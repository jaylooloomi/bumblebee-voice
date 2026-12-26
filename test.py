from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import math, struct, tempfile, wave
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
    root = Path(d)
    for name, hz, lyric in [('a',440,'[00:00]你好\n[00:00.50]'),
                            ('b',880,'[00:00]<00:00>世<00:00.25>界<00:00.50>')]:
        (root/f'{name}.lrc').write_text(lyric)
        with wave.open(str(root/f'{name}.wav'),'wb') as w:
            w.setparams((1,2,44100,0,'NONE',''))
            w.writeframes(b''.join(struct.pack('<h',int(14000*math.sin(i*2*math.pi*hz/44100))) for i in range(44100)))
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=["--no-sandbox","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    page=browser.new_page()
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    Thread(target=server.serve_forever,daemon=True).start()
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.set_input_files('#files',list(root.iterdir()))
    page.fill('#phrase','世界，你好！')
    page.click('#mix',timeout=3000)
    print(page.inner_text('#plan'))
    with page.expect_download(timeout=3000) as event:
        page.click('#save',timeout=3000)
    with wave.open(str(event.value.path())) as w:
        assert w.getnframes()==44100+3969
        samples=struct.unpack('<4410h',w.readframes(4410))
        assert sum(a<0<=b for a,b in zip(samples,samples[1:]))==87
    page.fill('#phrase','你好嗎')
    page.click('#mix')
    assert page.is_hidden('#result') and '嗎' in page.inner_text('#plan')
    assert page.evaluate("search('abc',[{key:'ab'},{key:'a'},{key:'bc'}]).map(x=>x.key)") == ['a','bc']
    page.select_option('#source','direct')
    page.set_input_files('#files',root/'a.wav')
    outputs=set()
    for mode in page.evaluate('Object.keys(modes)'):
        page.select_option('#mode',mode)
        page.click('#mix',timeout=3000)
        with page.expect_download(timeout=3000) as event:
            page.click('#save')
        data=event.value.path().read_bytes()
        assert len(data)>=88244 and data[:4]==b'RIFF'
        outputs.add(data[44:88244])
    assert len(outputs)==11
    assert page.evaluate("""() => {
        const f=processor('robot',0,44100)
        return f(.5)===.5
    }""")
    page.set_default_timeout(5000)
    page.click('#monitor')
    page.wait_for_selector('#monitor.active')
    page.click('#rec')
    page.wait_for_selector('#rec.active')
    page.wait_for_timeout(1000)
    page.click('#rec')
    page.wait_for_function('()=>file?.name==="mic.webm"')
    page.click('#monitor')
    page.click('#all')
    page.fill('#end','0.250')
    page.press('#end','Tab')
    with page.expect_download() as cut:
        page.click('#cut')
    with wave.open(str(cut.value.path())) as w:
        assert w.getnframes()==11025
    page.click('#undo')
    assert float(page.input_value('#end'))>.25
    page.fill('#label','مرحبا')
    page.click('#keep')
    page.click('#compose')
    page.fill('#phrase','مرحبا مرحبا')
    page.select_option('#cadence','1')
    page.click('#mix')
    assert page.is_visible('#result')
    browser.close()
