"""Network integration test for Kokoro, studio import and WAV playback."""
import sys
from playwright.sync_api import sync_playwright

root = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(root+'studio.html?voice=toon#speech')
    assert page.input_value('#speaker')=='toon'
    assert page.locator('#speaker option').count()==30
    page.set_default_timeout(180000)
    page.fill('#scriptText','你好')
    page.click('#generateVoice')
    assert '英文' in page.inner_text('#voiceStatus')
    for i in range(30):
        page.select_option('#speaker',index=i)
        page.select_option('#style',index=i if i<6 else 0)
        page.fill('#scriptText','Go. Now!' if 0<i<6 else 'Hello.')
        page.click('#generateVoice')
        page.wait_for_selector('#generateVoice:enabled')
        print(i,page.inner_text('#voiceStatus'),flush=True)
        assert page.is_visible('#voiceResult')
        page.wait_for_function("()=>document.querySelector('#voicePlayer').duration>.15")
        with page.expect_download() as event:
            page.click('#voiceSave')
        wav=event.value.path().read_bytes()
        assert wav[:4]==b'RIFF' and len(set(wav[44:]))>100
        page.click('#keepVoice')
        page.wait_for_selector('#result:not([hidden])')
        assert page.evaluate("innerWidth>=document.documentElement.scrollWidth")
    assert not errors,errors
    print('PASS',root)
    browser.close()
