const draft=el('draft'), accept=el('accept')
let proposal=''
async function generate(task,text,signal){
  if(!localAI)throw Error("AI 功能需在電腦上執行 python studio.py 並從本機網址開啟。")
  const vocabulary=[...new Set(clips.map(c=>c.label.trim()))].slice(0,80).map(s=>s.slice(0,50))
  const response=await fetch('/suggest',{method:'POST',signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({task,text,vocabulary,context:task==='reply'?lastReply:''})})
  if(!response.ok)throw Error('無法載入本機 AI，請確認已安裝相依套件、模型並以 python studio.py 啟動。')
  const result=await response.json()
  if(!result.text)throw Error('模型沒有回覆，請重試')
  return result.text
}
function missingText(path){return path.map(c=>c.missing||'').join('')}
function risk(s){
  return JSON.stringify([/[?？]/.test(s),s.match(/\d+/g),/不|沒|無|別|勿|\b(no|not|never)\b|n't/i.test(s)])
}
draft.oninput=()=>{accept.hidden=true;el('suggestion').textContent=''}
el('suggest').onclick=async()=>{
  const text=draft.value.trim()||phrase.value.trim()
  if(!text)return el('suggestion').textContent='請先輸入台詞'
  draft.value=text
  accept.hidden=true
  el('suggest').disabled=true
  el('suggestion').textContent='本機模型處理中…'
  try{
    proposal=await generate('rewrite',text)
    if(text!==draft.value)return
    const missing=missingText(search(proposal,clips))
    const warning=clean(text)===clean(proposal)?'模型保留了原句。\n':risk(text)!==risk(proposal)?'⚠ 問句、否定詞或數字可能改變，請仔細核對。\n':''
    el('suggestion').textContent=warning+proposal+'\n'+(missing?'缺少片段　'+missing:'素材可完整拼出')
    accept.hidden=false
  }catch(e){el('suggestion').textContent=e.message}
  finally{el('suggest').disabled=false}
}
accept.onclick=()=>{
  source.value='lyrics'
  source.onchange()
  phrase.value=proposal
  remember()
  phrase.oninput()
  mix.click()
  phrase.focus()
}
