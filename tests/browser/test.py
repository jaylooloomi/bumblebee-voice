from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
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
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[2]/'web'))
    Thread(target=server.serve_forever,daemon=True).start()
    page.goto(f'http://127.0.0.1:{server.server_port}/studio.html')
    page.click('a[href="#sample"]:visible')
    page.set_input_files('#files',list(root.iterdir()))
    page.fill('#phrase','世界，你好！')
    page.click('#mix',timeout=3000)
    print(page.inner_text('#plan'))
    with page.expect_download(timeout=3000) as event:
        page.click('#save',timeout=3000)
    with wave.open(str(event.value.path())) as w:
        assert w.getnframes()==44100+9041  # 205 ms between voices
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
    assert len(outputs)==15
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
    page.wait_for_function("()=>document.querySelector('#stored').textContent.startsWith('已儲存')")
    assert page.locator('#assets option').count()==3
    page.fill('#phrase','你好世界')
    page.select_option('#route','tv,walkie,fm')
    page.click('#mix')
    assert all(x in page.inner_text('#plan') for x in ['映像管電視','對講機','FM 收音機'])
    def audio_bytes():
        with page.expect_download() as event:
            page.click('#save')
        return event.value.path().read_bytes()
    original=audio_bytes()
    page.click("#libraryTools summary")
    with page.expect_download() as event:
        page.click('#backup')
    backup=root/'project.bee'
    event.value.save_as(backup)
    page.reload()
    page.wait_for_function("()=>document.querySelector('#phrase').value==='你好世界'")
    page.click('#mix')
    assert original==audio_bytes()
    assert page.evaluate("""() => search('the',[{label:'he',key:'he'}]).every(c=>c.missing)""")
    assert page.evaluate("""() => alternatives('go home',[
        {label:'go',key:'go'},{label:'home',key:'home'},{label:'go home',key:'gohome'}
    ]).length""")==2
    page.on('dialog',lambda dialog:dialog.accept())
    for _ in range(3):
        page.click('#remove')
    page.click("#mix")
    assert page.is_visible("#gaps button")
    page.set_input_files('#loadBackup',backup)
    page.wait_for_function('()=>catalog.size===3')
    page.click('#mix')
    assert original==audio_bytes()
    page.set_input_files('#loadBackup',root/'a.wav')
    page.wait_for_function("()=>document.querySelector('#status').textContent.includes('格式錯誤')")
    assert page.locator('#assets option').count()==3
    page.select_option('#choices select:first-of-type','robot')
    assert '機械蜂' in page.inner_text('#plan')
    assert audio_bytes()!=original
    page.fill('#label','你好')
    page.click('#keep')
    page.fill('#phrase','你 好')
    page.click('#mix')
    assert page.locator('#choices button').count()>=2
    page.click('#choices button:nth-of-type(2)')
    assert page.is_visible('#result')
    page.click('#patchClips')
    page.click('#insertMix')
    assert page.locator('.rail button').count()>0
    page.select_option('#lane','1')
    page.click('#insert')
    page.fill('#offset','1')
    page.fill('#inPoint','0')
    page.fill('#outPoint','0.4')
    page.click('#applyTrim')
    page.click('#bounce')
    page.click('#openExport')
    with page.expect_download() as export:
        page.click('#exportMix')
    with wave.open(str(export.value.path())) as w:
        assert abs(w.getnframes()-61740)<=1
    page.locator('.track input[type=checkbox]').nth(1).check()
    assert page.is_visible('#exportMix') and page.evaluate("muted[1]")
    page.click('#restartMix')
    assert page.evaluate('timeline.length')>=2
    page.click('#drop')
    page.click('#back')
    assert page.evaluate('timeline.at(-1).offset')==1
    page.evaluate("location.hash='labs'")
    page.click('#labs a')
    page.fill('#rules','hello=你好世界')
    page.fill('#question','Hello!')
    page.click('#ask')
    page.wait_for_function('()=>responseAudio && !responseAudio.paused')
    page.click('#interrupt')
    assert page.evaluate('responseAudio===null')
    # Exercise an isolated static host without sending local data.
    page.click('nav a[href="#tracks"]')
    page.click('a[href="#rewrite"]')
    page.fill("#draft","私密測試")
    page.click("#suggest")
    assert "本機" in page.inner_text("#suggestion")
    page.evaluate("generate=async () => '你好世界'")
    page.fill('#draft','世界你好')
    page.click('#suggest')
    page.click('#accept')
    assert page.input_value('#phrase')=='你好世界'
    page.evaluate("location.hash='labs'")
    page.click('#labs a')
    page.fill('#question','test')
    page.click('#ask')
    page.wait_for_function('()=>responseAudio && !responseAudio.paused')
    page.click('#interrupt')
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector('h1')
    page.click('.cta')
    page.wait_for_function('()=>timeline.length>=2')
    assert not errors,errors
    browser.close()
