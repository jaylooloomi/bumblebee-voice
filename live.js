const draft=el('draft'), accept=el('accept'), dialogue=el('dialogue')
let proposal='', turn=0, controller, speech, responseAudio, lastReply=''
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
try{el('rules').value=localStorage.getItem('bee-rules')||''}catch{}
el('rules').oninput=()=>{try{localStorage.setItem('bee-rules',el('rules').value)}catch{}}
function interrupt(){
  turn++
  controller?.abort()
  if(speech){
    speech.onstop=null
    if(speech.state==='recording')speech.stop()
    speech.stream.getTracks().forEach(t=>t.stop())
    speech=null
  }
  el('speak').textContent='● 開始說話'
  if(responseAudio){
    responseAudio.pause()
    URL.revokeObjectURL(responseAudio.src)
    responseAudio=null
  }
  dialogue.textContent='已停止'
  el('replyGaps').replaceChildren()
}
el('interrupt').onclick=interrupt
window.addEventListener('pagehide',interrupt)
function startTurn(){
  interrupt()
  controller=new AbortController()
  stopPreview()
  el('player').pause()
  el('bus').pause()
  return turn
}
async function answer(id,text){
  if(id!==turn)return
  if(!clean(text))return dialogue.textContent='請輸入問題或重新錄音'
  dialogue.textContent='你　'+text+'\n電台思考中…'
  try{
    const rule=el('rules').value.split('\n').map(s=>s.split('=')).find(([q,a])=>a?.trim()&&clean(q)===clean(text))
    const reply=rule?rule[1].trim().slice(0,250):await generate('reply',text,controller.signal)
    if(id!==turn)return
    if(reply==='...'){
      logTurn(text,'找不到適合的回覆',null)
      dialogue.textContent='你　'+text+'\n找不到適合的回覆，請新增常用問答或錄製更多片段。'
      return
    }
    const path=search(reply,clips,1)
    dialogue.textContent='你　'+text+'\n電台　'+reply
    const missing=missingText(path)
    if(!path.length||missing){
      dialogue.textContent+='\n未播放，請補錄缺詞'
      offerGaps(el('replyGaps'),groupMissing(path),reply)
      logTurn(text,reply,null)
      return
    }
    if(path.reduce((s,c)=>s+c.end-c.start,0)>60){
      dialogue.textContent+='\n回覆超過 60 秒，請縮短素材'
      return
    }
    const channels=(el('route').value||'fm,tv,walkie').split(',')
    path.forEach((c,i)=>c.channel=channels[i%channels.length])
    const data=render(path,true,'fm',strength.value/100)
    const blob=new Blob([data],{type:'audio/wav'})
    logTurn(text,reply,blob)
    responseAudio=new Audio(URL.createObjectURL(blob))
    lastReply=reply
    await responseAudio.play()
  }catch(e){if(id===turn)dialogue.textContent+='\n'+e.message}
}
el('ask').onclick=()=>answer(startTurn(),el('question').value.trim())
el('question').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)el('ask').click()}
el('speak').onclick=async()=>{
  if(!localAI){dialogue.textContent="語音辨識需要本機版。請改用文字輸入及常用問答。";return}
  if(speech){if(speech.state==="recording"){dialogue.textContent="本機辨識中…";speech.stop()}return}
  const id=startTurn()
  let stream
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(id!==turn){stream.getTracks().forEach(t=>t.stop());return}
    const r=new MediaRecorder(stream), chunks=[]
    speech=r
    r.ondataavailable=e=>chunks.push(e.data)
    r.onstop=async()=>{
      clearTimeout(timer)
      stream.getTracks().forEach(t=>t.stop())
      if(id!==turn)return
      speech=null
      el('speak').textContent='● 開始說話'
      dialogue.textContent='本機辨識中…'
      try{
        const ctx=new OfflineAudioContext(1,1,44100)
        const buffer=await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer())
        if(id!==turn)return
        const res=await fetch('/words',{method:'POST',signal:controller.signal,
          headers:{'Content-Type':'audio/wav',Language:el('lang').value},
          body:render([{file:{buffer},start:0,end:buffer.duration}],false)})
        if(!res.ok)throw Error()
        const {words}=await res.json()
        if(id!==turn)return
        el('question').value=words.map(w=>w.label).join('').trim().slice(0,250)
        await answer(id,el('question').value)
      }catch{if(id===turn)dialogue.textContent='未能辨識，請檢查錄音或本機 Whisper 服務。'}
    }
    r.start()
    const timer=setTimeout(()=>{if(r.state==='recording')r.stop()},30000)
    el('speak').textContent='■ 送出語音'
    dialogue.textContent='正在聽，最長 30 秒…'
  }catch{
    stream?.getTracks().forEach(t=>t.stop())
    if(id===turn){speech=null;dialogue.textContent='請允許麥克風存取。'}
  }
}
el('offlineNote').hidden=localAI
