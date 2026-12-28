const trackNames=['對白 A','對白 B','轉場','環境']
let timeline=[], selected=-1, past=[], mixURL
const gains=[1,1,.6,.4], muted=[false,false,false,false]
trackNames.forEach((name,i)=>el('lane').add(new Option(name,i)))
function dirty(){
  el('bus').pause()
  el('tracks').classList.remove('rolling')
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
  updateMeters()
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
      drawClip(b,c)
      b.title=c.name+' · '+c.offset.toFixed(2)+' s'
      b.dataset.index=i
      Object.assign(b.style,{left:c.offset/span*100+'%',width:duration(c)/span*100+'%',top:level*40+4+'px',background:['#ffca50','#f0eee1','#fe9779','#88dcca'][k]})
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
function insertClips(path,tune,alternate=false){
  const lane=+el('lane').value
  let offset=Math.max(0,...timeline.filter(c=>alternate||c.lane===lane).map(c=>c.offset+duration(c)))
  const fx=[]
  const additions=path.map((c,i)=>{
    if(tune&&i){
      const gap=tuneGap(i-1),start=Math.max(0,offset-tuneWing)
      fx.push({lane:2,fx:i-1,name:'手轉調頻',offset:start,inPoint:start-offset+tuneWing,outPoint:tuneSound(i-1,44100).length/44100,channel:'clean',amount:1})
      offset+=gap
    }
    const item={lane:alternate?i%2:lane,id:c.file.id,name:c.label||c.file.name,offset,inPoint:c.start,outPoint:c.end,
      channel:c.channel||mode.value,amount:strength.value/100}
    offset+=duration(item)
    return item
  })
  if(offset>600||fx.some(c=>c.offset+duration(c)>600))return el('trackStatus').textContent='時間軸上限 10 分鐘'
  checkpoint()
  timeline.push(...fx,...additions)
  selected=timeline.length-1
  paintTracks()
}
el('insert').onclick=()=>file?insertClips([selection()],0):el('trackStatus').textContent='請先載入素材'
el('insertMix').onclick=()=>currentPath?insertClips(currentPath,radio.checked&&!direct()):el('trackStatus').textContent='請先搜尋並合成'
el('applyTrim').onclick=()=>{
  const c=timeline[selected], asset=clipAsset(c)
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
  const levels=[new Float32Array(Math.ceil(n/735)),new Float32Array(Math.ceil(n/735))]
  for(const c of active){
    const asset=clipAsset(c)
    if(!asset)return el('trackStatus').textContent='缺少素材，請還原備份或移除片段：'+c.name
    const pcm=new Int16Array(render([{file:asset,start:c.inPoint,end:c.outPoint}],false,c.channel,c.amount),44)
    const start=Math.round(c.offset*rate)
    const eq=equalizer(c.lane)
    const balance=+el('cross').value/100
    const gain=gains[c.lane]*(c.lane===0?Math.min(1,1-balance):c.lane===1?Math.min(1,1+balance):1)
    for(let j=0;j<Math.min(pcm.length,Math.round(duration(c)*rate),n-start);j++){
      const x=eq(pcm[j]/32768)*gain
      samples[start+j]+=x
      if(c.lane<2)levels[c.lane][Math.floor((start+j)/735)]+=x*x/735
    }
  }
  deckLevels=levels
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

const sweeps=new Map()
function clipAsset(c){
  if(c.fx==null)return catalog.get(c.id)
  if(!sweeps.has(c.fx)){
    const data=tuneSound(c.fx,44100)
    sweeps.set(c.fx,{buffer:{duration:data.length/44100,getChannelData:()=>data}})
  }
  return sweeps.get(c.fx)
}
function drawClip(button,c){
  const data=clipAsset(c)?.buffer.getChannelData(0)
  if(!data)return
  const canvas=document.createElement('canvas')
  canvas.width=640;canvas.height=64
  const ctx=canvas.getContext('2d')
  const stride=duration(c)*44100/640
  ctx.fillStyle='#281b09'
  for(let x=0;x<640;x++){
    let peak=0
    const start=Math.floor(c.inPoint*44100+x*stride)
    for(let j=0;j<stride;j+=Math.max(1,Math.floor(stride/70)))peak=Math.max(peak,Math.abs(data[start+j]||0))
    const h=Math.min(32,Math.sqrt(peak)*36)
    ctx.fillRect(x,32-h,1,2*h)
  }
  button.append(canvas)
}
let deckLevels=[]
const decks=[...document.querySelectorAll('.deck')]
function updateMeters(){
  const bus=el('bus')
  el('tracks').classList.toggle('rolling',!bus.paused)
  decks.forEach((d,i)=>{
    const power=bus.paused?0:deckLevels[i]?.[Math.floor(bus.currentTime*60)]||0
    d.style.setProperty('--vu',Math.min(50,-49+Math.log10(1+power*30000)*29)+'deg')
  })
}
decks.forEach((deck,i)=>{
  const name=i?'B':'A'
  deck.innerHTML='<div class="gauge"><b>DECK '+name+'　 VU</b><i></i></div><button class="disc" aria-label="轉盤 '+name+' 拖曳定位，點擊播放或暫停"><svg viewBox="0 0 100 100"><path d="M5 20 42 37 47 57 18 44ZM95 20 58 37 53 57 82 44ZM20 51 45 62 49 84ZM80 51 55 62 51 84Z"/></svg></button><div class="pads"></div>'
  const disc=deck.querySelector('.disc'),bus=el('bus')
  let start,moved
  disc.onpointerdown=e=>{start=e.clientX;moved=false;disc.setPointerCapture(e.pointerId)}
  disc.onpointermove=e=>{
    if(!disc.hasPointerCapture(e.pointerId)||el('master').hidden||!bus.duration)return
    if(Math.abs(e.clientX-start)>4)moved=true
    if(moved)bus.currentTime=bus.duration*Math.max(0,Math.min(1,(e.clientX-disc.getBoundingClientRect().left)/disc.clientWidth))
  }
  disc.onclick=e=>{
    if(moved&&e.detail)return
    if(el('master').hidden)el('bounce').click()
    else if(bus.paused)bus.play()
    else bus.pause()
  }
  for(let j=0;j<4;j++){
    const pad=document.createElement('button')
    pad.textContent='C'+(j+1)
    pad.title='跳至 '+name+' 軌第 '+(j+1)+' 段'
    pad.onclick=()=>{
      const clip=timeline.filter(c=>c.lane===i).sort((a,b)=>a.offset-b.offset)[j]
      if(!clip){el('trackStatus').textContent='此定位鍵尚未對應片段';return}
      focusClip(timeline.indexOf(clip))
      if(el('master').hidden)el('bounce').click()
      if(!el('master').hidden){bus.currentTime=clip.offset;bus.play().catch(()=>{})}
    }
    deck.querySelector('.pads').append(pad)
  }
})
const bands=trackNames.map((name,i)=>{
  const strip=document.createElement('div')
  strip.textContent=['A','B','FX','AMB'][i]
  el('knobs').append(strip)
  return ['HIGH','MID','LOW'].map(band=>{
    const label=document.createElement('label')
    label.innerHTML='<span>'+band+'</span><i></i><input type="range" min="-12" max="12" value="0" aria-label="'+name+' '+band+' dB"><small>0 dB</small>'
    strip.append(label)
    const input=label.querySelector('input')
    input.oninput=()=>{
      label.style.setProperty('--turn',input.value*11+'deg')
      label.lastChild.textContent=input.value+' dB'
      dirty()
    }
    input.ondblclick=()=>{input.value=0;input.oninput()}
    return input
  })
})
function equalizer(lane){
  const [h,m,l]=bands[lane].map(input=>10**(+input.value/20))
  if(h===1&&m===1&&l===1)return x=>x
  let bass=0,mid=0
  return x=>{
    bass+=.035*(x-bass)
    mid+=.35*(x-mid)
    return bass*l+(mid-bass)*m+(x-mid)*h
  }
}
el('cross').oninput=dirty
el('flat').onclick=()=>{
  el('cross').value=0
  for(const input of bands.flat()){input.value=0;input.oninput()}
}
el('tryDJ').onclick=async()=>{
  const btn=el('tryDJ')
  btn.disabled=true
  try{
    await libraryReady
    const response=await fetch('sample.wav')
    if(!response.ok)throw Error()
    const bytes=await response.arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    const id=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
    const buffer=await new OfflineAudioContext(1,1,44100).decodeAudioData(bytes)
    const asset=catalog.get(id)||{id,buffer,name:'City · DJ',items:[]}
    if(!catalog.has(id)){
      catalog.set(id,asset)
      persist(asset)
      refresh()
    }
    const path=words.map((label,i)=>({label,file:asset,start:presets[0].cuts[i],end:Math.min(buffer.duration,presets[0].cuts[i+1]),channel:presets[0].cast[i][0]}))
    insertClips(path,true,true)
    el('bounce').click()
  }catch{el('trackStatus').textContent='示範載入失敗，請確認網路連線'}
  finally{btn.disabled=false}
}
paintTracks()
libraryReady.then(paintTracks)
