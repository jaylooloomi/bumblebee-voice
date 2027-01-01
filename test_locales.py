"""Bumblebee Voice landing page 4 locales x 5 widths. Outputs layout deviations ≥1px."""
import sys,json
from playwright.sync_api import sync_playwright
url=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8798/').rstrip('/')+'/fusion/?v=14'
main='header strong,header nav a,#uiLang,#mode,.field,.language,#roles,#go,.dial,.heading a,#examples button,#ranking button,#takes button,#features a,#features b'
dialog='dialog,#list label,#dismiss,#all,#shortlist,#ok'
def read(page, selectors):
    return page.evaluate("""s=>Array.from(document.querySelectorAll(s),el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      const name=el.id||el.closest('[id]')?.id||el.className||el.tagName
      return {name,box:[x,y,width,height].map(v=>Math.round(v*10)/10),overflow:Math.max(el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight),text:el.innerText?.slice(0,32)}
    })""",selectors)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(12000)
    t.goto(url)
    t.wait_for_selector('#uiLang',state='attached')
    fails=[]
    for w,h in [(320,670),(390,844),(768,1024),(1280,768),(1920,929)]:
        t.set_viewport_size({'width':w,'height':h})
        for lang in ('zh-TW','en','ja','ko'):
            if t.input_value('#uiLang')!=lang:
                t.select_option('#uiLang',lang)
            t.wait_for_function("l=>document.documentElement.lang===l&&document.querySelectorAll('#ranking button').length===30",arg=lang)
            t.evaluate("async()=>{await document.fonts.ready;window.scrollTo(0,0)}")
            t.wait_for_timeout(90)
            checks=t.evaluate("""()=>[document.documentElement.scrollWidth-innerWidth,
                  Array.from(document.querySelectorAll('#ranking button')).filter((b,i)=>!b.textContent.includes(roleName(voiceRanks.en[i]))).length,
                  document.querySelectorAll('#list input').length]""")
            blocks=read(t,main)
            t.evaluate("document.querySelector('#roles').click()")
            t.wait_for_selector('dialog[open]')
            blocks+=read(t,dialog)
            t.keyboard.press('Escape')
            if lang=='zh-TW':base=blocks
            diffs={}
            overflow={}
            for a,c in zip(base,blocks,strict=True):
                d=[round(v-u,1) for u,v in zip(a['box'],c['box'])]
                if max(map(abs,d))>=1:diffs.setdefault(c['name'],d)
                if c['overflow']>1 and c['name']!='#list':overflow.setdefault(c['name'],[c['text'],c['overflow']])
            if checks!=[0,0,30] or diffs or overflow:
                fails.append([w,lang,checks,diffs,overflow])
                print('WARN',w,lang,checks,'delta(xywh)',diffs,'overflow',overflow,flush=True)
    print('errors',errors,'cases failed',len(fails))
    b.close()
    sys.exit(int(bool(fails or errors)))
