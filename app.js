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
files.onchange=async()=>{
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
      if(!lyrics){notes.push(name+' 缺少同名 LRC');continue}
      try{
        const decoded=await ctx.decodeAudioData(await audio.arrayBuffer())
        const buffer=ctx.createBuffer(1,decoded.length,44100)
        const mono=buffer.getChannelData(0)
        for(let i=0;i<decoded.numberOfChannels;i++){
          const channel=decoded.getChannelData(i)
          for(let j=0;j<mono.length;j++) mono[j]+=channel[j]/decoded.numberOfChannels
        }
        const items=parse(await lyrics.text(),{name,buffer},buffer.duration)
        clips.push(...items)
        notes.push(name+'　'+items.length+' 段')
      }catch{notes.push(name+' 讀取失敗，請檢查音檔格式')}
    }
    library.textContent=notes.join('\n')||'請同時選取音檔與 LRC'
  }finally{
    files.disabled=false
    mix.disabled=!clips.length
  }
}
mix.onclick=()=>{
  reset()
  const path=search(phrase.value,clips)
  const plan=el('plan')
  const missing=path.map(c=>c.missing||'').join('')
  if(!path.length){plan.textContent='請輸入文字';return}
  plan.textContent=path.map(c=>c.missing?'缺字　'+c.missing:
    c.label+'　'+c.file.name+'　'+c.start.toFixed(3)+' – '+c.end.toFixed(3)+' 秒').join('\n')
  if(missing){plan.textContent+='\n請補充片段或修改句子。';return}
  if(path.reduce((t,c)=>t+c.end-c.start,0)>600){
    plan.textContent+='\n輸出超過 10 分鐘，請縮短句子或補上歌詞結束時間。';return
  }
  url=URL.createObjectURL(new Blob([render(path,radio.checked)],{type:'audio/wav'}))
  el('player').src=el('save').href=url
  el('result').hidden=false
}
phrase.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing) mix.click()}
