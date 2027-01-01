"""Optional integration test. Run studio.py first and pass a short spoken WAV and exact transcript."""
import sys
import wave
from pathlib import Path
from playwright.sync_api import sync_playwright

def check_voice(path, transcript):
    with wave.open(str(path)) as rec:
        seconds=rec.getnframes()/rec.getframerate()
    assert 1<seconds<25
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/chromium',args=[
            '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+str(path.resolve())])
        page=b.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(e))
        page.set_default_timeout(120000)
        page.goto('http://127.0.0.1:8000/studio.html')
        page.click('a[href="#rewrite"]')
        page.fill('#draft','我今天很開心')
        page.click('#suggest')
        page.wait_for_selector('#accept')
        print(page.inner_text('#suggestion'))
        page.click('a[href="#sample"]:visible')
        page.select_option('#source','direct')
        page.set_input_files('#files',path)
        page.wait_for_selector('#wave')
        page.fill('#label',transcript)
        page.click('#keep')
        page.click('footer a[href="#labs"]')
        page.click('#labs a')
        page.fill('#question','Please repeat the phrase.')
        page.click('#ask')
        page.wait_for_function("()=>!dialogue.textContent.includes('思考')")
        print(page.inner_text('#dialogue'))
        assert '電台' in page.inner_text('#dialogue') or '找不到適合' in page.inner_text('#dialogue')
        page.click('#interrupt')
        page.fill('#rules',transcript+'='+transcript)
        page.click('nav a[href="#tracks"]')
        page.click('a[href="#desk"]')
        page.select_option('#lang','en')
        page.click('footer a[href="#labs"]')
        page.click('#labs a')
        page.click('#speak')
        page.wait_for_function('()=>speech?.state==="recording"')
        page.wait_for_timeout(seconds*990)
        page.click('#speak')
        page.wait_for_function("()=>!speech&&!dialogue.textContent.includes('辨識中')&&!dialogue.textContent.includes('思考')")
        print(page.inner_text('#dialogue'))
        assert page.evaluate('clean(el("question").value)===clean(el("label").value)')
        page.wait_for_function('()=>responseAudio&&!responseAudio.paused',timeout=4000)
        page.click('#interrupt')
        assert page.evaluate('responseAudio===null')
        assert not errors,errors
        b.close()

if __name__=='__main__':
    check_voice(Path(sys.argv[1]),sys.argv[2])
