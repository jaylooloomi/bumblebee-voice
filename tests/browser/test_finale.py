from playwright.sync_api import sync_playwright
import sys

base_url = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/') + '/'
url=base_url
with sync_playwright() as p:
    t=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']).new_page()
    t.set_default_timeout(12000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.route('https://huggingface.co/**',lambda r:r.abort())
    t.goto(url+'fusion/?v=22')
    t.select_option('#lang','tw')
    t.click('#roles')
    t.click('#shortlist')
    t.evaluate("""()=>document.querySelectorAll('#list input').forEach(x=>x.checked=x.value==='stadium')""")
    t.click('#ok')
    t.fill('#line','出發！')
    t.click('#go')
    t.wait_for_function("()=>document.querySelector('audio').duration>1")
    assert t.evaluate("""async()=>{
      const test=(line,id='stadium',mode='cinematic')=>stadiumFinale([{id,line}],true,mode,new AbortController().signal)
      return !(await test('出發？'))&&!(await test('明天出發！'))&&!(await test('出發！','am'))&&!(await test('出發！','stadium','core'))
    }""")
    t.goto(url+'studio.html?v=22#speech')
    t.select_option('#speaker','stadium')
    t.fill('#scriptText','出發！')
    for m in ['cinematic','solo','chaos','vintage']:
        t.select_option('#style',m)
        with t.expect_download() as d:
            t.click('#generateVoice')
            t.click('#voiceSave')
        assert len(d.value.path().read_bytes())>88000
    assert not errors,errors
    print('PASS',url)
