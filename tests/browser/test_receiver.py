from playwright.sync_api import sync_playwright
import sys
root=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(9000)
 t.goto(root+'fusion/index.html?v=14')
 assert t.get_attribute('.repo','href')=='https://github.com/jaylooloomi/bumblebee-voice'
 for w in (320,390,1440):
  t.set_viewport_size(dict(width=w,height=900))
  assert t.evaluate("document.querySelector('.repo').getBoundingClientRect().right<=innerWidth"),w
 for lang in ['en','tw']:
  t.select_option('#lang',lang)
  t.click('#go')
  t.wait_for_selector('#rxFace img[src$="am.png"]')
  t.wait_for_function("()=>document.querySelector('#receiver.tuning')!==null")
  t.wait_for_selector('#rxFace img[src$="orbit.png"]')
  t.evaluate("document.querySelector('audio').pause()")
  t.wait_for_selector('#receiver.paused')
  t.locator('main').screenshot(path='/tmp/receiver.png')
  for sec,id in [(t.evaluate('lang=>radioDemos[lang].cinematic.cuts[2]+.1',lang),'stadium'),(.1,'am')]:
   t.evaluate("s=>document.querySelector('audio').currentTime=s",sec)
   t.wait_for_selector('#rxFace img[src$="'+id+'.png"]')
  t.evaluate("document.querySelector('audio').play()")
  t.wait_for_selector('#receiver',state='hidden')
  t.locator('#examples .sample').first.click()
  t.wait_for_selector('#receiver.floating #rxFace img[src$="orbit.png"]')
  t.locator('#ranking button').first.click()
  t.wait_for_selector('#receiver.floating #rxFace img[src$="'+('boss' if lang=='en' else 'walkie')+'.png"]')
  t.locator('#ranking button').first.click()
  t.wait_for_selector('#receiver',state='hidden')
 assert not errors,errors
 print('PASS',root)
