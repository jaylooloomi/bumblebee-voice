import sys
from playwright.sync_api import sync_playwright

base_url = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/') + '/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 errors=[]; t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(10000)
 t.goto(base_url+'studio.html?v=31#tracks')
 for w in [1040,320,390,768,1440]:
  t.set_viewport_size({'width':w,'height':1050})
  assert t.locator(".vu-plate").count()==2
  assert t.locator("#scriptText").is_hidden()
  t.screenshot(path=f'/tmp/st{w}.png')
  for l in ['en','ja','ko','zh-TW']:
   t.select_option('#uiLang',l)
   assert t.evaluate('document.documentElement.scrollWidth')<=w,(w,l)
 for a in ['sample','desk','effects','labs','speech','rewrite','labs','talk','tracks','sample']:
  if a=='labs':
   t.evaluate("location.hash='labs'")
   t.wait_for_selector('#labs')
  else:
   t.click('a[href="#'+a+'"]:visible')
  print(a,t.locator('#toolName').inner_text())
 t.click('#tryDJ')
 t.wait_for_function('channels.some(c=>c.power>0)')
 t.click('#pauseDecks')
 assert not errors,errors
 print('PASS')
