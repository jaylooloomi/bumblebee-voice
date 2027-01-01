"""Validate live PCM, replay, take selection and first-screen geometry."""
import sys,wave,struct
from playwright.sync_api import sync_playwright
root=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(15000)
    t.goto(root+'fusion/?v=8')
    for w,h in [(1920,929),(1440,900),(1366,768),(1280,720),(1024,768),(768,1024),(390,844),(375,667),(320,568)]:
        t.set_viewport_size(dict(width=w,height=h))
        def geometry():
            return t.evaluate("""()=>[...document.querySelectorAll('.language svg')].map(e=>[e.getBoundingClientRect().x,e.getBoundingClientRect().y])""")
        initial=geometry()
        t.select_option('#lang','tw')
        assert geometry()==initial,(w,initial,geometry())
        t.select_option('#lang','en')
        bottom=t.evaluate("document.querySelector('.dial').getBoundingClientRect().bottom")
        print(w,h,bottom,flush=True)
        assert bottom<=h and t.evaluate("innerWidth>=document.documentElement.scrollWidth")
    t.set_viewport_size(dict(width=1380,height=900))
    t.goto(root+'studio.html?v=8#tracks')
    t.click('#recordMix')
    t.wait_for_function('()=>recording')
    t.click('a[href="#sample"]:visible')
    t.click('#tryDJ')
    t.wait_for_function('()=>prepared')
    t.click('#bounce')
    t.wait_for_timeout(280)
    t.fill('#cross','100')
    t.locator('#knobs input').nth(3).fill('8')
    t.wait_for_timeout(680)
    t.fill('#cross','0')
    t.click('#pauseDecks')
    t.wait_for_timeout(120)
    t.evaluate('send(channels[0],{seek:13000})')
    t.wait_for_timeout(120)
    mark=t.evaluate('takeFrames')
    disc=t.locator('.disc').first
    disc.scroll_into_view_if_needed()
    box=disc.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    t.mouse.move(x,y)
    t.mouse.down()
    t.wait_for_timeout(80)
    for delta in (55,-40,45):
        t.mouse.move(x+delta,y,steps=10)
    t.mouse.up()
    t.click('#recordMix')
    if not t.is_visible("#sample"): t.click('a[href="#sample"]:visible')
    t.wait_for_selector('#takeSave')
    t.evaluate("el('takePlayer').play()")
    t.wait_for_function("()=>el('takePlayer').currentTime>.1")
    first=t.get_attribute('#takeSave','href')
    assert first==t.get_attribute('#takePlayer','src')
    with t.expect_download() as download:t.click('#takeSave')
    with wave.open(str(download.value.path())) as f:
        n=f.getnframes()
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,44100)
        samples=struct.unpack('<%dh'%n,f.readframes(n))
        assert n==t.evaluate('takeFrames')
        assert max(samples[:mark])>500 and max(samples[mark+9500:])>300
        print('frames',n,'scratch peak',max(samples[mark+9500:]))
    t.click('#recordMix')
    t.wait_for_function('()=>recording')
    t.click('#bounce')
    t.wait_for_timeout(400)
    t.click('#recordMix')
    if not t.is_visible("#sample"): t.click('a[href="#sample"]:visible')
    t.wait_for_selector('#takeSave')
    assert first!=t.get_attribute('#takeSave','href')
    t.select_option('#takeList',index=0)
    assert first==t.get_attribute('#takePlayer','src')==t.get_attribute('#takeSave','href')
    for w in (320,390,1024):
        t.set_viewport_size(dict(width=w,height=844))
        assert t.evaluate("innerWidth>=document.documentElement.scrollWidth"),w
    assert not errors,errors
    print('PASS',root)
