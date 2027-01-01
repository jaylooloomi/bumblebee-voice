const wave=el('wave'), editor=el('editor'), begin=el('begin'), finish=el('end')
const rec=el('rec'), monitor=el('monitor'), listen=el('listen')
const say=text=>el('status').textContent=text
let file, historyStack=[], bank=[], anchor, mic, recorder, context, node, preview
const languages={'':'自動偵測',zh:'中文',en:'English',ja:'日本語',ko:'한국어',es:'Español',fr:'Français',de:'Deutsch',it:'Italiano',pt:'Português',th:'ไทย',vi:'Tiếng Việt',ar:'العربية',hi:'हिन्दी',id:'Indonesia'}
for(const [code,name] of Object.entries(languages)) el('lang').add(new Option(name,code))

function stopPreview(){
  if(preview){preview.pause();URL.revokeObjectURL(preview.src);preview=null}
  listen.textContent='▶ 選區試聽'
}
function clearStudio(){
  stopPreview()
  file=null
  bank=[]
  editor.hidden=true
  el('tokens').replaceChildren()
  el('label').value=''
  say('')
}
function openStudio(input){
  file=input
  editor.hidden=false
  historyStack=[]
  el('zoom').value=1
  select(0,file.buffer.duration,false)
  redraw()
}
function selection(){
  return {file,start:+begin.value,end:+finish.value,label:el('label').value||'選區'}
}
function select(a,b,remember=true){
  if(remember) historyStack.push([+begin.value,+finish.value])
  const d=file.buffer.duration
  a=Math.min(Math.max(0,a),Math.max(0,d-.001))
  b=Math.min(d,Math.max(a+.001,b))
  begin.value=a
  finish.value=b
  el('undo').disabled=!historyStack.length
  stopPreview()
  reset()
  draw()
}
function redraw(){
  if(!file)return
  wave.width=Math.max(1,el('scroll').clientWidth*el('zoom').value)
  draw()
}
function draw(){
  const ctx=wave.getContext('2d'), w=wave.width, data=file.buffer.getChannelData(0)
  const scale=w/file.buffer.duration
  ctx.clearRect(0,0,w,170)
  ctx.fillStyle='#514120'
  ctx.fillRect(begin.value*scale,0,(finish.value-begin.value)*scale,170)
  ctx.fillStyle='#d8e5df'
  for(let x=0;x<w;x+=100) ctx.fillText((x/scale).toFixed(3)+'s',x,14)
  ctx.fillStyle='#65e2c2'
  const stride=data.length/w
  for(let x=0;x<w;x++){
    let lo=0,hi=0
    for(let j=Math.floor(x*stride);j<(x+1)*stride && j<data.length;j+=Math.max(1,Math.floor(stride/256))){
      hi=Math.max(hi,data[j]);lo=Math.min(lo,data[j])
    }
    const scaleY=70*Number(el('amplitude').value)
    const top=Math.min(70,hi*scaleY), bottom=Math.min(70,-lo*scaleY)
    ctx.fillRect(x,95-top,1,1+top+bottom)
  }
  ctx.fillStyle='#ffce40'
  for(const s of [begin.value,finish.value])ctx.fillRect(s*scale-1,0,2,170)
}
el('zoom').oninput=redraw
window.addEventListener('resize',redraw)
const time=e=>e.offsetX/wave.width*file.buffer.duration
wave.onpointerdown=e=>{
  wave.setPointerCapture(e.pointerId)
  anchor=time(e)
  historyStack.push([+begin.value,+finish.value])
}
wave.onpointermove=e=>{
  if(anchor!=null) select(Math.min(anchor,time(e)),Math.max(anchor,time(e)),false)
}
wave.onlostpointercapture=()=>anchor=null
for(const input of [begin,finish]){
  input.onfocus=()=>input.before=[+begin.value,+finish.value]
  input.onchange=()=>{
    if(input.before)historyStack.push(input.before)
    select(+begin.value,+finish.value,false)
  }
}
el('all').onclick=()=>select(0,file.buffer.duration)
el('undo').onclick=()=>select(...historyStack.pop(),false)
listen.onclick=async()=>{
  if(preview)return stopPreview()
  if(+finish.value-begin.value>600)return say('請選取 10 分鐘內的範圍')
  const data=render([selection()],false,mode.value,strength.value/100)
  preview=new Audio(URL.createObjectURL(new Blob([data],{type:'audio/wav'})))
  preview.loop=el('loop').checked
  preview.onended=stopPreview
  listen.textContent='■ 停止'
  try{await preview.play()}catch{stopPreview()}
}
el('loop').onchange=()=>{if(preview)preview.loop=el('loop').checked}
function adjust(){
  node?.port.postMessage([mode.value,strength.value/100])
  if(preview){stopPreview();listen.click()}
}
mode.addEventListener('change',adjust)
strength.addEventListener('change',adjust)

function token(c){
  const btn=document.createElement('button')
  btn.textContent=c.label
  btn.onclick=()=>{
    select(c.start,c.end)
    el('label').value=c.label
    el('scroll').scrollLeft=c.start/file.buffer.duration*wave.width-30
  }
  el('tokens').append(btn)
}
function updateBank(){
  file.items=bank
  persist(file)
  refresh()
}
el('keep').onclick=()=>{
  const c=selection()
  c.key=clean(c.label)
  if(!clean(el('label').value))return say('請輸入片段文字')
  c.kind='manual'
  bank=bank.filter(old=>old.key!==c.key||old.start!==c.start||old.end!==c.end)
  bank.unshift(c)
  el('tokens').replaceChildren()
  bank.forEach(token)
  updateBank()
  say('已加入 '+c.label+'，可在搜尋結果中比較候選。')
}
el('compose').onclick=()=>{
  if(!clips.length && !bank.length)return say('先辨識或手動加入片段')
  source.value='lyrics'
  mode.onchange()
  files.multiple=true
  files.accept='audio/*,.lrc'
  phrase.hidden=phrase.labels[0].hidden=radio.parentElement.hidden=false
  el('instructions').textContent=instructions
  mix.textContent='搜尋並合成'
  updateBank()
  phrase.focus()
}
el('asr').onclick=async()=>{
  if(!localAI)return say("AI 辨識需要啟動本機版。")
  const original=file
  if(file.buffer.duration>600)return say('辨識上限為 10 分鐘')
  el('asr').disabled=true
  say('本機辨識中，首次使用會下載 Whisper 模型…')
  try{
    const response=await fetch('/words',{method:'POST',headers:{'Content-Type':'audio/wav',Language:el('lang').value},
      body:render([{file,start:0,end:file.buffer.duration}],false)})
    if(!response.ok)throw Error()
    const {words,language}=await response.json()
    if(original!==file)return
    const items=words.map(w=>({...w,file,key:clean(w.label),end:Math.min(w.end,file.buffer.duration)}))
      .filter(c=>c.key && c.end>c.start)
    if(!items.length)return say('未辨識到語音，請指定語言或手動標記')
    bank=bank.filter(c=>c.kind!=='asr')
    bank.push(...items.map(c=>({...c,kind:'asr'})))
    el('tokens').replaceChildren()
    bank.forEach(token)
    phrase.value=items.map(c=>c.label).join('').trim().slice(0,250)
    el('compose').click()
    say(language+' · '+items.length+' 個詞。點詞選取波形，修正後可重新加入。')
  }catch{if(original===file)say('辨識失敗，請確認以 python studio.py 啟動並完成模型下載。')}
  finally{el('asr').disabled=false}
}

async function microphone(){
  if(!mic)mic=await navigator.mediaDevices.getUserMedia({audio:true})
  return mic
}
function release(){
  if(!context && !recorder){
    mic?.getTracks().forEach(t=>t.stop())
    mic=null
  }
}
function disconnect(){
  node?.disconnect()
  node=null
  context?.close()
  context=null
  monitor.classList.remove('active')
  monitor.textContent='耳機監聽'
  release()
}
monitor.onclick=async()=>{
  if(context)return disconnect()
  monitor.disabled=true
  try{
    context=new AudioContext()
    await context.resume()
    await context.audioWorklet.addModule('studio/library/monitor.js')
    node=new AudioWorkletNode(context,'monitor',{outputChannelCount:[1]})
    context.createMediaStreamSource(await microphone()).connect(node).connect(context.destination)
    adjust()
    monitor.classList.add('active')
    monitor.textContent='關閉監聽'
  }catch{disconnect();say('請使用 localhost 或 HTTPS，允許麥克風並確認支援 AudioWorklet。')}
  finally{monitor.disabled=false}
}
rec.onclick=async()=>{
  if(recorder){rec.disabled=true;recorder.stop();return}
  rec.disabled=true
  try{
    const chunks=[]
    recorder=new MediaRecorder(await microphone())
    recorder.ondataavailable=e=>chunks.push(e.data)
    recorder.onstop=async()=>{
      const recording=new File(chunks,['mic.webm'],{type:recorder.mimeType})
      recorder=null
      release()
      rec.classList.remove('active')
      rec.textContent='● 追加錄音'
      source.value='direct'
      source.onchange()
      const transfer=new DataTransfer()
      transfer.items.add(recording)
      files.files=transfer.files
      await files.onchange()
      rec.disabled=false
    }
    recorder.start()
    source.disabled=files.disabled=true
    rec.classList.add('active')
    rec.textContent='■ 停止並加入素材庫'
  }catch{recorder=null;release();say('無法錄音，請檢查麥克風權限。')}
  finally{rec.disabled=false}
}
window.addEventListener('pagehide',()=>{disconnect();mic?.getTracks().forEach(t=>t.stop())})
el('cadence').onchange=reset
el('cut').onclick=()=>{
  if(+finish.value-begin.value>600)return say('請選取 10 分鐘內的範圍')
  const link=document.createElement('a')
  link.download='selection-'+mode.value+'.wav'
  link.href=URL.createObjectURL(new Blob([render([selection()],false,mode.value,strength.value/100)],{type:'audio/wav'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
