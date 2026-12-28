const trackNames=['對白 A','對白 B','轉場','環境']
let timeline=[], selected=-1, past=[], mixURL
const gains=[1,1,.6,.4], muted=[false,false,false,false]
trackNames.forEach((name,i)=>el('lane').add(new Option(name,i)))
function dirty(){
  el('bus').pause()
  if(mixURL)URL.revokeObjectURL(mixURL)
  el('master').hidden=true
  syncPosition()
}
function storeLevels(){
  try{localStorage.setItem('bee-levels',JSON.stringify({muted,gains}))}catch{}
}
function checkpoint(){
  past.push(timeline.map(c=>({...c})))
  if(past.length>30)past.shift()
  dirty()
}
function focusClip(i){
  selected=i
  const c=timeline[i]
  el('trim').hidden=!c
  if(c)for(const key of ['offset','inPoint','outPoint'])el(key).value=c[key]
  document.querySelectorAll('.rail button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.index===i))
}
function duration(c){return c.outPoint-c.inPoint}
let visibleSeconds=5, frameId
function activeTracks(){
  return timeline.filter(c=>!muted[c.lane]&&gains[c.lane]>0)
}
function syncPosition(){
  const seconds=el('master').hidden?0:el('bus').currentTime
  el('lanes').style.setProperty('--head',seconds/visibleSeconds*100+'%')
  el('clock').textContent='播放 '+seconds.toFixed(2)+' 秒　·　成品 '+Math.max(0,...activeTracks().map(c=>c.offset+duration(c))).toFixed(2)+' 秒'
}
function follow(){
  cancelAnimationFrame(frameId)
  syncPosition()
  if(!el('bus').paused)frameId=requestAnimationFrame(follow)
}
for(const event of ['playing','pause','seeked','ended'])el('bus').addEventListener(event,follow)
function drawScale(span){
  visibleSeconds=span
  const ruler=document.createElement('div')
  ruler.className='ruler'
  for(let k=0;k<=5;k++){
    const tick=document.createElement('span')
    tick.textContent=+(span*k/5).toFixed(1)+'s'
    ruler.append(tick)
  }
  el('lanes').append(ruler)
  syncPosition()
}
function paintTracks(){
  const span=Math.max(5,...timeline.map(c=>Math.ceil(c.offset+duration(c)+1)))
  el('lanes').replaceChildren()
  drawScale(span)
  trackNames.forEach((name,k)=>{
    const row=document.createElement('div')
    row.className='track'
    row.innerHTML=name+' <label><input type="checkbox">靜音</label><input aria-label="'+name+' 音量" type="range" max="150"><div class="rail"></div>'
    const [mute,vol]=row.querySelectorAll('input')
    mute.checked=muted[k]
    vol.value=gains[k]*100
    mute.onchange=()=>{muted[k]=mute.checked;storeLevels();dirty()}
    vol.oninput=()=>{gains[k]=vol.value/100;storeLevels();dirty()}
    const rail=row.lastChild
    rail.onclick=e=>{
      if(e.target!==rail || el('master').hidden)return
      el('bus').currentTime=Math.min(el('bus').duration||0,span*e.offsetX/rail.clientWidth)
    }
    let level=0,last=-1
    timeline.map((c,i)=>({c,i})).filter(x=>x.c.lane===k).sort((a,b)=>a.c.offset-b.c.offset).forEach(({c,i})=>{
      level=c.offset<last?level+1:0
      last=Math.max(last,c.offset+duration(c))
      const b=document.createElement('button')
      b.textContent=c.name
      b.title=c.name+' · '+c.offset.toFixed(2)+' s'
      b.dataset.index=i
      Object.assign(b.style,{left:c.offset/span*100+'%',width:duration(c)/span*100+'%',top:level*40+4+'px',background:['#ffca50','#76dcc0','#fe9779','#bfa6ff'][k]})
      rail.style.minHeight=Math.max(parseInt(rail.style.minHeight)||0,level*40+44)+'px'
      let origin
      b.onclick=()=>focusClip(i)
      b.onpointerdown=e=>{focusClip(i);origin=e.clientX;b.setPointerCapture(e.pointerId)}
      const position=e=>Math.max(0,Math.min(600-duration(c),c.offset+(e.clientX-origin)*span/rail.clientWidth))
      b.onpointermove=e=>{if(origin!=null)b.style.left=position(e)/span*100+'%'}
      b.onpointerup=e=>{
        if(origin!=null && Math.abs(e.clientX-origin)>1){
          checkpoint()
          c.offset=+position(e).toFixed(3)
        }
        origin=null
        paintTracks()
      }
      b.onpointercancel=()=>{origin=null;paintTracks()}
      rail.append(b)
    })
    el('lanes').append(row)
  })
  el('trackStatus').textContent='檢視範圍 0 — '+span+' 秒　·　'+timeline.length+' 個片段'
  el('back').disabled=!past.length
  focusClip(selected)
  try{localStorage.setItem('bee-tracks',JSON.stringify(timeline))}catch{el('trackStatus').textContent+=' 無法儲存時間軸'}
}
function insertClips(path,gap){
  const lane=+el('lane').value
  let offset=Math.max(0,...timeline.filter(c=>c.lane===lane).map(c=>c.offset+duration(c)))
  const additions=path.map(c=>{
    const item={lane,id:c.file.id,name:c.label||c.file.name,offset,inPoint:c.start,outPoint:c.end,
      channel:c.channel||mode.value,amount:strength.value/100}
    offset+=duration(item)+gap
    return item
  })
  if(offset-gap>600)return el('trackStatus').textContent='時間軸上限 10 分鐘'
  checkpoint()
  timeline.push(...additions)
  selected=timeline.length-1
  paintTracks()
}
el('insert').onclick=()=>file?insertClips([selection()],0):el('trackStatus').textContent='請先載入素材'
el('insertMix').onclick=()=>currentPath?insertClips(currentPath,radio.checked ? .09 : 0):el('trackStatus').textContent='請先搜尋並合成'
el('applyTrim').onclick=()=>{
  const c=timeline[selected], asset=catalog.get(c.id)
  const [offset,inPoint,outPoint]=['offset','inPoint','outPoint'].map(id=>el(id).valueAsNumber)
  if(!asset||!(offset>=0&&inPoint>=0&&outPoint-inPoint>=.001&&outPoint<=asset.buffer.duration&&offset+outPoint-inPoint<=600))
    return el('trackStatus').textContent='請檢查素材及時間範圍'
  checkpoint()
  Object.assign(c,{offset,inPoint,outPoint})
  paintTracks()
}
el('drop').onclick=()=>{checkpoint();timeline.splice(selected,1);selected=-1;paintTracks()}
el('back').onclick=()=>{timeline=past.pop();selected=-1;dirty();paintTracks()}
el('bounce').onclick=()=>{
  dirty()
  const active=activeTracks()
  if(!active.length)return el('trackStatus').textContent='沒有可播放的片段'
  const rate=44100
  const n=Math.ceil(Math.max(...active.map(c=>c.offset+duration(c)))*rate)
  const buffer=new AudioBuffer({length:n,sampleRate:rate}), samples=buffer.getChannelData(0)
  for(const c of active){
    const asset=catalog.get(c.id)
    if(!asset)return el('trackStatus').textContent='缺少素材，請還原備份或移除片段：'+c.name
    const pcm=new Int16Array(render([{file:asset,start:c.inPoint,end:c.outPoint}],false,c.channel,c.amount),44)
    const start=Math.round(c.offset*rate)
    for(let j=0;j<Math.min(pcm.length,Math.round(duration(c)*rate),n-start);j++)
      samples[start+j]+=pcm[j]/32768*gains[c.lane]
  }
  const bytes=render([{file:{buffer},start:0,end:n/rate}],false,'clean',1,rate,false)
  mixURL=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
  el('bus').src=el('exportMix').href=mixURL
  el('master').hidden=false
  el('bus').play().catch(()=>{})
}
try{
  const levels=JSON.parse(localStorage.getItem('bee-levels'))
  if(levels){Object.assign(muted,levels.muted);Object.assign(gains,levels.gains)}
}catch{}
try{timeline=JSON.parse(localStorage.getItem('bee-tracks')||'[]')}catch{}
paintTracks()
