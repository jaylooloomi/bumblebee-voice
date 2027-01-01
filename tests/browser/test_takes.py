"""Restart Chromium with a temporary profile and verify saved WAVs and remix copies."""
import sys,tempfile
from playwright.sync_api import sync_playwright
root=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with tempfile.TemporaryDirectory() as profile,sync_playwright() as p:
    errors=[]
    def start():
        ctx=p.chromium.launch_persistent_context(profile,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        t=ctx.pages[0]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.set_default_timeout(12000)
        t.goto(root+'studio.html?v=9')
        t.evaluate('Promise.all([takesLoaded,libraryReady])')
        return ctx,t
    ctx,t=start()
    t.click('#recordMix')
    t.wait_for_function('()=>recording')
    t.click('a[href="#sample"]:visible')
    t.click('#tryDJ')
    t.wait_for_function('()=>channels[0].power>.00001')
    t.wait_for_timeout(700)
    t.click('#recordMix')
    t.wait_for_function("()=>takeStatus.textContent.includes('已儲存')")
    t.click('a[href="#sample"]:visible')
    t.once('dialog',lambda d:d.accept('雨夜 / Remix'))
    t.click('#renameTake')
    t.wait_for_function("()=>takeList.selectedOptions[0].text==='雨夜 / Remix'")
    with t.expect_download() as d:t.click('#takeSave')
    first=d.value.path().read_bytes()
    ctx.close()
    ctx,t=start()
    t.click('a[href="#sample"]:visible')
    assert t.inner_text('#takeList')=='雨夜 / Remix'
    with t.expect_download() as d:t.click('#takeSave')
    assert d.value.path().read_bytes()==first
    t.evaluate("takePlayer.play()")
    t.wait_for_function('()=>takePlayer.currentTime>.1')
    for lane in (0,1):
        t.click('#send'+'AB'[lane])
        t.wait_for_function(f'()=>timeline.at(-1).liveTake&&timeline.at(-1).lane==={lane}')
    t.click('#patchAtmos')
    for kind in ['motor','static','rain']:
        t.select_option('#ambience',kind)
        t.click('#hearBed')
        t.wait_for_function('()=>previewBed.currentTime>.05')
        t.click('#addBed')
        assert t.evaluate('timeline.at(-1).bed')==kind
    for w in (1440,390,320):
        t.set_viewport_size(dict(width=w,height=900))
        t.locator('.timelineBox').screenshot(path='/tmp/timeline'+str(w)+'.png')
        assert t.evaluate('innerWidth>=document.documentElement.scrollWidth'),w
    t.once('dialog',lambda d:d.dismiss())
    t.click('#deleteTake')
    assert t.is_visible('#takePlayer')
    t.once('dialog',lambda d:d.accept())
    t.click('#deleteTake')
    t.wait_for_selector('#takePlayer',state='hidden')
    t.reload()
    t.evaluate('Promise.all([takesLoaded,libraryReady])')
    assert t.evaluate('takes.size===0&&timeline.filter(c=>c.liveTake).length===2&&timeline.every(c=>!!clipAsset(c))')
    t.click('#bounce')
    t.wait_for_function('()=>channels[3].power>0&&channels[0].power>0')
    t.click('header>a')
    t.wait_for_selector('#line')
    t.goto(root)
    t.wait_for_selector('#line')
    t.click('a[href="#voices"]')
    assert t.is_visible('#ranking')
    assert not errors,errors
    ctx.close()
    print('PASS',root)
