"""Exercise all eight fast paths, role constraints and studio director dispatch."""
import sys
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

url=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/').rstrip('/')+'/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(url+'fusion/?v=20')
    t.set_default_timeout(12000)
    assert t.input_value('#mode')=='cinematic'
    for lang in ['en','tw']:
        t.select_option('#lang',lang)
        for i,mode in enumerate(['cinematic','chaos','vintage','core']):
            t.select_option('#mode',mode)
            pos=t.eval_on_selector('#line','e=>e.getBoundingClientRect().top+scrollY')
            t.click('#go')
            t.wait_for_selector('#receiver:visible')
            t.wait_for_selector('#result:visible')
            assert t.get_attribute('#save','href')=='../'+paths[f'fusion/v2-{lang}-{mode}.wav']+'?v=30'
            assert t.eval_on_selector('#line','e=>e.getBoundingClientRect().top+scrollY')==pos
            t.wait_for_function("()=>document.querySelector('audio').currentTime>.2")
            t.locator('#examples .sample').nth(i).click()
            t.wait_for_selector('#receiver.floating:visible')
            t.locator('#examples .sample').nth(i).click()
            t.wait_for_selector('#receiver',state='hidden')
            assert t.eval_on_selector('#line','e=>e.getBoundingClientRect().top+scrollY')==pos
            print(lang,mode,'OK',flush=True)
    t.goto(url+'studio.html?v=20#speech')
    assert t.input_value('#style')=='cinematic'
    assert t.evaluate("""()=>{
      const {parts,mood}=directPerformance('全員注意，鎖定目標，出發！',true,['chief','auto','stadium'],null,'cinematic')
      return mood==='military'&&parts.map(p=>p.id).join(',')==='chief,auto,stadium'
    }""")
    assert not errors,errors
