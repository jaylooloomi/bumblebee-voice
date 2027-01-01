"""Network integration test for Taiwanese Mandarin and Kokoro, studio import and WAV playback."""
import sys
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

root = sys.argv[1] if len(sys.argv)>1 and sys.argv[1]!="--tw" else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(root+'studio.html?voice=toon#speech')
    assert page.input_value('#speaker')=='toon'
    assert page.locator('#speaker option').count()==31
    page.set_default_timeout(180000)
    tw='--tw' in sys.argv
    if tw:
        assert page.evaluate("""async dictPath=>{
            const dict=await (await fetch(dictPath)).json()
            return twPhones('大家好',dict)==='ㄉㄚˋ ㄐㄧㄚˉ ㄏㄠˇ。' &&
                   twPhones('垃圾',dict)==='ㄌㄜˋ ㄙㄜˋ。' &&
                   twPhones('銀行',dict)==='ㄧㄣˊ ㄏㄤˊ。'
        }""", paths["zhuyin.json"])
    page.fill('#scriptText','你好 Hello')
    page.click('#generateVoice')
    assert '英文' in page.inner_text('#voiceStatus')
    for i in range(36 if tw else 30):
        page.click('nav a[href="#tracks"]')
        page.select_option('#speaker',index=i%30)
        page.select_option('#style',index=max(0,i-29) if tw else (i if i<6 else 0))
        text='Go. Now!' if 0<i<6 else 'Hello.'
        if tw:
            text='今天我們一起去台北。' if i<30 else '大家好，我是大黃蜂。我們一起出發吧！'
        page.fill('#scriptText',text)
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
