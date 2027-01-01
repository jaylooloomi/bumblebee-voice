"""Check the public browser features with an isolated profile and a fake microphone."""
import sys
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=[
        '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(60000)
    page.goto(url+'classic.html')
    page.click('#play')
    for i in range(3):
        page.wait_for_function(f"()=>document.querySelectorAll('.stations button')[{i}].classList.contains('on')")
    page.wait_for_function("()=>document.querySelector('#demo').ended")
    page.click('#encore')
    page.wait_for_function("()=>demo.currentSrc.endsWith('/tw-encore.wav')&&!demo.paused")
    assert page.locator('.try').get_attribute('href')=='studio.html?voice=tw-encore#sample'
    for i in range(3,6):
        page.wait_for_function(f"()=>stations[{i}].classList.contains('on')")
    page.click('#steel')
    page.wait_for_function("()=>demo.currentSrc.endsWith('steel.wav')&&demo.currentTime>.05")
    roles=page.evaluate('stationsData.map(s=>s[0])')
    assert len(roles)==len(set(roles))==30
    for i,kind in enumerate(roles):
        if i%6==0:
            page.select_option('#group',str(i//6))
        page.locator('.stations button').nth(i).click()
        page.wait_for_function("src=>demo.currentSrc.endsWith(src)&&!demo.paused&&demo.currentTime>.05",arg=paths[f'tw-{kind}.wav'])
    page.select_option('#audition','en')
    page.wait_for_function("()=>demo.currentSrc.endsWith('/auto.wav')&&!demo.paused&&demo.currentTime>.05")
    page.click('#play')
    assert page.evaluate('demo.paused && innerWidth>=document.documentElement.scrollWidth')
    assert page.locator('.try').get_attribute('href')=='studio.html?voice=auto#sample'
    page.click('#play')
    page.wait_for_function('()=>!demo.paused')
    page.click('#play')
    page.click('.try')
    page.click('#demoLoad')
    page.wait_for_selector('#result:not([hidden])')
    assert page.locator('#tokens button').count()==3
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.click('#demoLoad')
    page.wait_for_selector('#result:not([hidden])')
    page.wait_for_selector('#demoLoad:enabled')
    assert page.locator('#assets option').count()==1
    phrase='I wish to stay with the boy today'
    page.fill('#phrase',phrase)
    page.click('#mix')
    assert page.locator('#gaps button').count()==1
    assert 'today' in page.inner_text('#gaps')
    page.click('#gaps button')
    page.click('#cancelGap')
    assert page.input_value('#phrase')==phrase
    page.click('#gaps button')
    page.wait_for_selector('#finishGap:enabled')
    page.wait_for_timeout(850)
    page.click('#finishGap')
    page.wait_for_selector('#result:not([hidden])')
    assert page.input_value('#phrase')==phrase
    assert page.input_value('#route')=='tv,walkie,fm'
    assert page.locator('#assets option').count()==2
    page.click('#quickTrack')
    assert page.locator('.rail button').count()==1
    page.click('#bounce')
    page.wait_for_function("()=>channels.some(d=>d.p>4410)")
    assert page.evaluate("parseFloat(el('lanes').style.getPropertyValue('--head'))>0")
    page.evaluate("location.hash='labs'")
    page.click('#labs a')
    assert '成品' in page.inner_text('#clock') and '檢視範圍' in page.inner_text('#trackStatus')
    page.fill('#rules','hello=I wish to stay')
    page.fill('#question','hello')
    page.click('#ask')
    page.wait_for_function('()=>responseAudio&&!responseAudio.paused')
    page.click('#interrupt')
    assert 'I wish to stay' in page.inner_text('#log')
    page.reload()
    page.click('#log button')
    page.wait_for_function('()=>responseAudio&&!responseAudio.paused')
    page.click('a[href="#sample"]:visible')
    for choice,preview in [('中文跨時空切台','tw-encore.wav'),('中文城市切台','tw-demo.wav'),('跨時空切台','encore.wav'),('城市切台','demo.wav')]:
        page.select_option('#preset',label=choice)
        page.click('#demoLoad')
        page.wait_for_selector('#demoLoad:enabled')
        assert page.evaluate("""async name=>{
            const bytes=async src=>new Uint8Array(await (await fetch(src)).arrayBuffer())
            const a=await bytes(url),b=await bytes(name)
            return a.length===b.length && a.every((v,i)=>v===b[i])
        }""",paths[preview]),preview
    for role in roles:
        page.select_option('#preset',role)
        page.click('#demoLoad')
        page.wait_for_selector('#demoLoad:enabled')
        assert page.evaluate("id=>currentPath?.length===1&&currentPath[0].file.name===id+'.wav'",role),role
    page.on('dialog',lambda d:d.accept())
    page.evaluate("location.hash='labs'")
    page.click('#labs a')
    page.click('#wipe')
    page.reload()
    page.wait_for_function('()=>!!historyDB')
    assert page.inner_text('#log')==''
    assert not errors,errors
    print('PASS',url)
    browser.close()
