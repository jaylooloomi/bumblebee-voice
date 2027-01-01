"""Live controls and independent AudioWorklet transport, tested in Chromium."""
import sys
from playwright.sync_api import sync_playwright
root=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page(viewport={'width':1340,'height':960})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(12000)
    t.goto(root+'studio.html?v=7#tracks')
    t.click('a[href="#sample"]:visible')
    t.click('#tryDJ')
    t.wait_for_function("()=>channels[0].power>.00001")
    t.click('#pauseDecks')
    t.wait_for_timeout(100)
    t.locator('.deck .toggle').nth(1).click()
    t.wait_for_function('()=>channels[1].running&&!channels[0].running')
    t.locator('.deck .pads button').nth(0).click()
    t.wait_for_function('()=>channels[0].running&&channels[1].running')
    t.fill('#cross','100')
    t.wait_for_function('()=>channels[0].power<1e-10&&channels[0].running')
    t.fill('#cross','0')
    t.wait_for_function('()=>channels[0].power>1e-6')
    t.locator('#knobs input').first.fill('9')
    assert t.evaluate("channels[0].running&&deckSettings(0)[0]>2")
    t.click('#pauseDecks')
    t.wait_for_timeout(100)
    t.evaluate('send(channels[0],{seek:13000})')
    t.wait_for_timeout(100)
    before=t.evaluate('channels[1].p')
    t.locator(".disc").first.scroll_into_view_if_needed()
    t.evaluate("window.observed=[];channels[0].node.port.addEventListener('message',e=>observed.push(e.data))")
    box=t.locator('.disc').first.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    t.mouse.move(x,y)
    t.mouse.down()
    t.wait_for_timeout(80)
    t.mouse.move(x+40,y,steps=6)
    t.wait_for_function('()=>observed.some(d=>d.p>14900&&d.power>1e-9)')
    t.evaluate("observed.length=0")
    t.mouse.move(x-30,y,steps=6)
    t.wait_for_function('()=>observed.some(d=>d.p<12500&&d.power>1e-9)')
    t.mouse.up()
    assert t.evaluate('channels[1].p')==before
    for w in [1440,390,320]:
        t.set_viewport_size({'width':w,'height':960})
        assert t.evaluate('innerWidth>=document.documentElement.scrollWidth')
    t.goto(root+'fusion/?v=6')
    for language in ['en','tw']:
        t.select_option('#lang',language)
        t.click('#roles')
        assert t.locator('#list input:checked').count()==10
        assert t.evaluate("voiceRanks[lang.value].slice(0,10).every(id=>document.querySelector('#list input[value='+id+']').checked)")
        t.click('#ok')
    t.click('#roles')
    t.locator('#list input').first.check()
    t.click('#ok')
    t.click('#roles')
    assert t.locator('#list input').first.is_checked()
    assert not errors,errors
    print('PASS',root)
