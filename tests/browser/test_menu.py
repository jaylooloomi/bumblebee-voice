from playwright.sync_api import sync_playwright
import sys

base_url = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/') + '/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(has_touch=True)
 t.set_default_timeout(9000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 for path in ['fusion/','studio.html','classic.html']:
  t.goto(base_url+path+'?v=34',timeout=30000)
  for w in [1060,320,390,768]:
   t.set_viewport_size(dict(width=w,height=780))
   for s in t.locator('select:visible').all():
    if not s.is_enabled() or not s.locator('option').count():continue
    s.scroll_into_view_if_needed()
    if w==390:s.tap()
    else:s.click()
    m=t.locator('#bee-menu')
    m.wait_for()
    r=m.bounding_box()
    assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w and r['y']+r['height']<=780,(path,w,r)
    assert t.evaluate('document.documentElement.scrollWidth')<=w,(path,w)
    if w==1060 and s.get_attribute('id')=='uiLang':t.screenshot(path='/tmp/m34'+path.split('/')[0]+'.png')
    t.keyboard.press('Escape')
    assert not m.is_visible()
  if path!='classic.html':
   for l in ['en','ja','ko','zh-TW']:
    t.click('#uiLang')
    t.locator('#bee-menu [role=option]').nth(['zh-TW','en','ja','ko'].index(l)).click()
    assert t.input_value('#uiLang')==l
  if path=='studio.html':
   t.select_option("#speaker",index=0)
   t.click('#speaker')
   t.keyboard.press('End')
   t.keyboard.press('Enter')
   assert t.input_value('#speaker')=='ranked'
  print(path,'PASS',flush=True)
 assert not errors,errors
