import sys
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

paths = json.loads((Path(__file__).resolve().parents[2] / 'scripts/paths.json').read_text(encoding='utf-8'))

root=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 t.set_default_timeout(11000)
 requests=[]
 t.on('request',lambda r:requests.append(r.url))
 t.route('https://cdn.jsdelivr.net/**',lambda route:route.abort())
 for lang in ['en','tw']:
  t.goto(root+'fusion/?v=12')
  assert t.is_visible("#ranking") and t.locator("#ranking button").count()==30
  t.select_option('#lang',lang)
  t.click('#go')
  t.wait_for_selector('#result:visible')
  t.wait_for_function("()=>document.querySelector('audio').currentTime>0")
  name=paths[f'fusion/v2-{lang}-cinematic.wav']+'?v=30'
  assert t.get_attribute('#save','href')=='../'+name
  assert t.locator('audio').get_attribute('src')=='../'+name
  assert not any('jsdelivr' in x or 'huggingface' in x for x in requests)
  print(lang,t.inner_text('output'))
 for action in ('again','custom','cast'):
  t.goto(root+'fusion/?v=12')
  if action=='again':
   t.click('#go');t.wait_for_selector('#result:visible')
  elif action=='custom':t.fill('#line','Hello world')
  else:
   t.click('#roles');t.locator('#list input').first.check();t.click('#ok')
  with t.expect_request('**/kokoro-js*/**'):t.click('#again' if action=='again' else '#go')
  t.wait_for_function("()=>!document.body.classList.contains('busy')")
 print('PASS')
