const localAI=["http://127.0.0.1:8000","http://localhost:8000"].includes(location.origin)
let currentPath=null
const el = id=>document.getElementById(id)
const files=el('files'), phrase=el('phrase'), mix=el('mix'), radio=el('radio')
let clips=[], url
function reset(){
  currentPath=null
  el('result').hidden=true
  el('player').pause()
  if(url) URL.revokeObjectURL(url)
  el('plan').textContent=''
  el('choices').replaceChildren()
  el('gaps').replaceChildren()
}
radio.onchange=reset
phrase.oninput=()=>{
  reset()
  if(!direct())mix.disabled=files.disabled||(!clips.length&&!clean(phrase.value))
}
const mode=el('mode'), strength=el('strength'), source=el('source')
const direct=()=>source.value==='direct'
const instructions=el('instructions').textContent
for(const [id,[name]] of Object.entries(modes)) mode.add(new Option(name,id))
mode.value="clean"
mode.onchange=strength.oninput=()=>{
  reset()
  strength.disabled=mode.value==="clean" && (direct() || !el("route").value)
  el('amount').textContent=strength.disabled?'—':strength.value+'%'
  el('hint').textContent=modes[mode.value][1]
}
mode.onchange()
source.onchange=()=>{
  refresh()
  mode.onchange()
  files.value=''

  files.multiple=!direct()
  files.accept=direct()?'audio/*':'audio/*,.lrc'
  phrase.hidden=phrase.labels[0].hidden=radio.parentElement.hidden=direct()
  el('instructions').textContent=direct()?'選一個音檔即可套用效果，無需歌詞。素材會自動儲存在此瀏覽器。':instructions
  mix.textContent=direct()?'套用效果':'搜尋並合成'
}
files.onchange=()=>importAudio([...files.files])
async function importAudio(list, label=''){
  let active=file
  source.disabled=el("rec").disabled=picker.disabled=el("remove").disabled=true
  reset()
  mix.disabled=files.disabled=true
  const library=el('library')
  library.textContent='解碼中…'
  const notes=[]
  try{
    const ctx=new OfflineAudioContext(1,1,44100)
    for(const audio of list.filter(f=>! /\.lrc$/i.test(f.name))){
      const name=audio.name
      const lyrics=list.find(f=>f.name.toLowerCase()===name.replace(/\.[^.]+$/,'.lrc').toLowerCase())
      if(!direct() && !lyrics && !label){notes.push(name+' 缺少同名 LRC');continue}
      try{
        const bytes=await audio.arrayBuffer()
        const digest=await crypto.subtle.digest("SHA-256",bytes)
        const id=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
        const decoded=await ctx.decodeAudioData(bytes)
        const buffer=ctx.createBuffer(1,decoded.length,44100)
        const mono=buffer.getChannelData(0)
        for(let i=0;i<decoded.numberOfChannels;i++){
          const channel=decoded.getChannelData(i)
          for(let j=0;j<mono.length;j++) mono[j]+=channel[j]/decoded.numberOfChannels
        }
        const asset=catalog.get(id)||{id,name,buffer,items:[]}
        if(lyrics){
          const items=parse(await lyrics.text(),asset,buffer.duration)
          if(!items.length){notes.push(name+' 沒有有效時間標記');continue}
          asset.items=[...asset.items.filter(c=>c.kind!=='lrc'),...items.map(c=>({...c,kind:'lrc'}))]
        }
        if(label&&!asset.items.some(c=>c.label===label&&c.start===0&&c.end===buffer.duration)){
          asset.items.unshift({file:asset,label,key:clean(label),start:0,end:buffer.duration,kind:'manual'})
        }
        catalog.set(id,asset)
        persist(asset)
        active=asset
      }catch{notes.push(name+' 讀取失敗，請檢查音檔格式')}
    }
  }finally{
    source.disabled=files.disabled=el('rec').disabled=picker.disabled=false
    activate(active)
    files.value=''
    if(notes.length)library.textContent+='\n'+notes.join('\n')
  }
  return !notes.length
}
el("route").onchange=mode.onchange
mix.onclick=()=>mixFrom(clips)
function mixFrom(items){
  stopPreview()
  const channels=direct()?[]:el('route').value.split(',').filter(Boolean)
  const cadence=+el('cadence').value||(channels.length?1:0)
  const paths=direct()?[[selection()]]:alternatives(phrase.value,items,cadence)
  for(const path of paths)path.forEach((c,i)=>c.channel=channels[i%channels.length]||mode.value)
  showPath(paths,0)
}
function showPath(paths,index){
  reset()
  const path=paths[index]
  if(paths.length>1)paths.forEach((_,i)=>{
    const btn=document.createElement('button')
    btn.textContent='候選 '+(i+1)
    btn.disabled=i===index
    btn.onclick=()=>showPath(paths,i)
    el('choices').append(btn)
  })
  const plan=el('plan')
  const missing=path.map(c=>c.missing||'').join('')
  if(!path.length){plan.textContent='請輸入文字';return}
  const grouped=groupMissing(path)
  plan.textContent=grouped.map(c=>c.missing?'缺字　'+c.missing:
    modes[c.channel][0]+' · '+c.label+'　'+c.file.name+'　'+c.start.toFixed(3)+' – '+c.end.toFixed(3)+' 秒').join('\n')
  if(missing){offerGaps(el('gaps'),grouped,phrase.value);return}
  if(!direct())path.forEach((c,i)=>{
    const field=document.createElement('select')
    field.setAttribute('aria-label','片段 '+(i+1)+' 音色')
    for(const [key,[name]] of Object.entries(modes)){
      field.add(new Option((i+1)+' · '+c.label+' / '+name,key))
    }
    field.value=c.channel
    field.onchange=()=>{
      c.channel=field.value
      showPath(paths,index)
    }
    el('choices').append(field)
  })
  if(path.reduce((t,c)=>t+c.end-c.start,0)>600){
    plan.textContent+='\n輸出超過 10 分鐘，請縮短句子或補上歌詞結束時間。';return
  }
  currentPath=path
  url=URL.createObjectURL(new Blob([render(path,!direct() && radio.checked,mode.value,strength.value/100)],{type:'audio/wav'}))
  el('save').download='bumblebee-voice-'+mode.value+'.wav'
  el('player').src=el('save').href=url
  el('result').hidden=false
}
phrase.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing) mix.click()}
