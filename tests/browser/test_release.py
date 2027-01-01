"""Smoke-test a staged Pages subpath or the deployed GitHub Pages URL."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip('/') + '/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t = browser.new_page(viewport={'width':1060,'height':820})
    errors = []
    t.on('pageerror',lambda exc: errors.append(str(exc)))
    t.on('response',lambda r: errors.append(r.url) if r.status>=400 and r.url.startswith(url) else None)
    t.goto(url+'?release=36')
    t.wait_for_selector('#go')
    assert t.url.startswith(url+'fusion/')
    assert t.locator('script[src*="/home/home.js"]').count()
    for lang in ['en','tw']:
        t.select_option('#lang',lang)
        for mode in ['cinematic','chaos','vintage','core']:
            t.select_option('#mode',mode)
            t.click('#go')
            t.wait_for_function("document.querySelector('audio').currentTime>.15")
            assert '/assets/audio/demos/' in t.get_attribute('#save','href')
            t.evaluate("document.querySelector('audio').pause()")
            print(lang,mode,'OK',flush=True)
    t.goto(url+'studio.html?release=36#labs')
    t.click('#labs a')
    t.wait_for_selector('#question')
    t.click('header a[href="#tracks"]')
    t.click('#tracks a[href="#sample"]')
    t.click('#tryDJ')
    t.wait_for_function('channels.some(c=>c.power>0)')
    t.click('#pauseDecks')
    t.goto(url+'preview/?release=36')
    t.wait_for_selector('header')
    t.goto(url+'classic.html?release=36')
    t.wait_for_selector('header')
    assert not errors, errors
    print('PASS',url)
