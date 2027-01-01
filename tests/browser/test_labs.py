import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    for route in ['fusion/','studio.html','classic.html']:
        t.goto(sys.argv[1]+route+'?v=37')
        assert not t.locator('header a[href*="#labs"],#features a[href*="#labs"]').count()
        for w in (320,390,768,1060,1440):
            t.set_viewport_size(dict(width=w,height=810))
            assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(route,w)
        if route != 'fusion/':
            assert not t.locator('a[href$="#labs"]:visible').count()
            continue
        assert t.locator('a[href$="#labs"]').count()==1
        t.click('footer a:last-child[href$="#labs"]')
        t.wait_for_selector('#labs')
        t.click('#labs a')
        t.wait_for_selector('#question')
        for lang in ['en','ja','ko','zh-TW']:
            t.select_option('#uiLang',lang)
        t.click('header a[href="#tracks"]')
        t.wait_for_selector('#console')
        print(route,'PASS',flush=True)
    assert not errors,errors
