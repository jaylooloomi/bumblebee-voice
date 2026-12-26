const el = id=>document.getElementById(id)
const files=el('files'), phrase=el('phrase'), mix=el('mix'), radio=el('radio')
let clips=[], url
function reset(){
  el('result').hidden=true
  el('player').pause()
  if(url) URL.revokeObjectURL(url)
  el('plan').textContent=''
}
phrase.oninput=radio.onchange=reset
const mode=el('mode'), strength=el('strength'), source=el('source')
const direct=()=>source.value==='direct'
const instructions=el('instructions').textContent
for(const [id,[name]] of Object.entries(modes)) mode.add(new Option(name,id))
mode.value="clean"
mode.onchange=strength.oninput=()=>{
  reset()
  strength.disabled=mode.value==='clean'
  el('amount').textContent=strength.disabled?'—':strength.value+'%'
  el('hint').textContent=modes[mode.value][1]
}
mode.onchange()
source.onchange=()=>{
  clearStudio()
  reset()
  clips=[]
  files.value=''
  mix.disabled=true
  el('library').textContent=''
  files.multiple=!direct()
  files.accept=direct()?'audio/*':'audio/*,.lrc'
  phrase.hidden=phrase.labels[0].hidden=radio.parentElement.hidden=direct()
  el('instructions').textContent=direct()?'選一個音檔即可套用效果，無需歌詞。切換工作模式會清空曲庫。':instructions
  mix.textContent=direct()?'套用效果':'搜尋並合成'
}
files.onchange=async()=>{
  clearStudio()
  source.disabled=true
  reset()
  clips=[]
  mix.disabled=files.disabled=true
  const library=el('library')
  library.textContent='解碼中…'
  const list=[...files.files], notes=[]
  try{
    const ctx=new OfflineAudioContext(1,1,44100)
    for(const audio of list.filter(f=>! /\.lrc$/i.test(f.name))){
      const name=audio.name
      const lyrics=list.find(f=>f.name.toLowerCase()===name.replace(/\.[^.]+$/,'.lrc').toLowerCase())
      if(!direct() && !lyrics){notes.push(name+' 缺少同名 LRC');continue}
      try{
        const decoded=await ctx.decodeAudioData(await audio.arrayBuffer())
        const buffer=ctx.createBuffer(1,decoded.length,44100)
        const mono=buffer.getChannelData(0)
        for(let i=0;i<decoded.numberOfChannels;i++){
          const channel=decoded.getChannelData(i)
          for(let j=0;j<mono.length;j++) mono[j]+=channel[j]/decoded.numberOfChannels
        }
        const items=direct()?[{file:{name,buffer},start:0,end:buffer.duration,label:"全段"}]:parse(await lyrics.text(),{name,buffer},buffer.duration)
        clips.push(...items)
        notes.push(name+'　'+items.length+' 段')
      }catch{notes.push(name+' 讀取失敗，請檢查音檔格式')}
    }
    library.textContent=notes.join('\n')||'請同時選取音檔與 LRC'
  }finally{
    source.disabled=files.disabled=false
    mix.disabled=!clips.length
    if(direct() && clips.length) openStudio(clips[0].file)
  }
}
mix.onclick=()=>{
  reset()
  const path=direct()?[selection()]:search(phrase.value,clips,+el("cadence").value)
  const plan=el('plan')
  const missing=path.map(c=>c.missing||'').join('')
  if(!path.length){plan.textContent='請輸入文字';return}
  plan.textContent=path.map(c=>c.missing?'缺字　'+c.missing:
    c.label+'　'+c.file.name+'　'+c.start.toFixed(3)+' – '+c.end.toFixed(3)+' 秒').join('\n')
  if(missing){plan.textContent+='\n請補充片段或修改句子。';return}
  if(path.reduce((t,c)=>t+c.end-c.start,0)>600){
    plan.textContent+='\n輸出超過 10 分鐘，請縮短句子或補上歌詞結束時間。';return
  }
  url=URL.createObjectURL(new Blob([render(path,!direct() && radio.checked,mode.value,strength.value/100)],{type:'audio/wav'}))
  el('save').download='voice-fm-bee-'+mode.value+'.wav'
  el('player').src=el('save').href=url
  el('result').hidden=false
}
phrase.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing) mix.click()}
