"""Homepage transport, language validation and failed share, without a model."""
import sys
from playwright.sync_api import sync_playwright

base_url = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/') + '/'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width, lang, bad in [(375,'en','中文'), (1280,'tw','Hello')]:
        page = browser.new_page(viewport={'width':width, 'height':760})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(8000)
        page.goto(base_url.rstrip('/')+'/fusion/')
        page.select_option('#lang',lang)
        page.evaluate("document.querySelector('audio').defaultPlaybackRate=.5")
        page.click('#go')
        page.wait_for_function("document.querySelector('audio').currentTime>.1")
        page.click('#go')
        page.wait_for_selector('#go[data-action=resume]')
        player = page.locator('audio')
        assert player.evaluate('a=>a.paused')
        pos = player.evaluate('a=>a.currentTime')
        for locale in ['en','ja','ko','zh-TW']:
            page.select_option('#uiLang',locale)
            assert player.evaluate('a=>a.currentTime') == pos
        player.evaluate('a=>{a.currentTime=0; a.onemptied=()=>window.reloaded=true}')
        page.click('#go')
        page.wait_for_selector('#go[data-action=pause]')
        assert not page.evaluate('window.reloaded')
        page.fill('#line',bad)
        page.click('#go')
        page.wait_for_selector('output:visible')
        assert player.evaluate('a=>a.paused') and page.is_hidden('#receiver')
        page.route('**/*.wav*',lambda r:r.fulfill(status=503))
        page.click('#share')
        page.wait_for_function("document.querySelector('output').textContent.includes('WAV')")
        assert not errors,errors
        print('PASS',width,lang)
        page.close()
