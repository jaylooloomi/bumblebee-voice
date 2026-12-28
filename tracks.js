const trackNames=['對白 A','對白 B','轉場','環境']
let timeline=[], selected=-1, past=[], mixURL
const gains=[1,1,.6,.4], muted=[false,false,false,false]
trackNames.forEach((name,i)=>el('lane').add(new Option(name,i)))
function dirty(){
  stopDesk()
  prepared=false
  channels.forEach(d=>d.p=0)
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
let visibleSeconds=5
function activeTracks(){
  return timeline.filter(c=>!muted[c.lane]&&gains[c.lane]>0)
}
function syncPosition(){
  const seconds=el('master').hidden?0:Math.max(...channels.map(d=>d.p))/44100
  el('lanes').style.setProperty('--head',seconds/visibleSeconds*100+'%')
  el('clock').textContent='播放 '+seconds.toFixed(2)+' 秒　·　成品 '+Math.max(0,...activeTracks().map(c=>c.offset+duration(c))).toFixed(2)+' 秒'
}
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
    mute.onchange=()=>{muted[k]=mute.checked;storeLevels();adjust()}
    vol.oninput=()=>{gains[k]=vol.value/100;storeLevels();adjust()}
    const rail=row.lastChild
    rail.onclick=e=>{
      if(e.target!==rail || el('master').hidden)return
      channels.forEach(d=>send(d,{seek:Math.min(d.length,44100*span*e.offsetX/rail.clientWidth)}))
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
const decks=[...document.querySelectorAll('.deck')]
const channels=trackNames.map(()=>({p:0,running:false,power:0,length:0,first:0}))
let engineReady,deskAudio,prepared=false
function deckSettings(i){
  const x=+el('cross').value/100
  const gain=muted[i]?0:gains[i]*(i===0?Math.min(1,1-x):i===1?Math.min(1,1+x):1)
  return [...bands[i].map(b=>10**(+b.value/20)),gain]
}
function adjust(){
  channels.forEach((d,i)=>d.node?.port.postMessage({controls:deckSettings(i)}))
  syncPosition()
}
function send(d,msg){
  if(msg.running!=null)d.running=msg.running
  if(msg.seek!=null)d.p=msg.seek
  d.node?.port.postMessage(msg)
}
function stopDesk(){
  channels.forEach(d=>send(d,{running:false,touch:false}))
}
function displayDesk(){
  channels.forEach((d,i)=>{
    const deck=decks[i]
    el('lanes').children[i+1]?.style.setProperty('--head',d.p/44100/visibleSeconds*100+'%')
    if(!deck)return
    deck.style.setProperty('--vu',Math.min(50,-49+Math.log10(1+d.power*30000)*29)+'deg')
    deck.querySelector('svg').style.transform='rotate('+d.p/44100*200+'deg)'
    deck.querySelector('.toggle').textContent=(d.running?'Ⅱ 暫停 ':'▶ 播放 ')+(i?'B':'A')
    deck.querySelector('time').textContent=(d.p/44100).toFixed(2)+' s'
  })
  syncPosition()
}
function lanePCM(i){
  const clips=timeline.filter(c=>c.lane===i)
  const length=Math.ceil(Math.max(0,...clips.map(c=>c.offset+duration(c)))*44100)
  const data=new Float32Array(length)
  for(const c of clips){
    const asset=clipAsset(c)
    if(!asset)throw Error('缺少素材，請還原備份或移除片段：'+c.name)
    const pcm=new Int16Array(render([{file:asset,start:c.inPoint,end:c.outPoint}],false,c.channel,c.amount),44)
    const start=Math.round(c.offset*44100)
    const n=Math.min(pcm.length,Math.round(duration(c)*44100),length-start)
    for(let j=0;j<n;j++)data[start+j]+=pcm[j]/32768
  }
  return data
}
async function readyDesk(arm=false){
  el('takePlayer').pause()
  if(!timeline.length&&!arm){el('trackStatus').textContent='請先載入雙台示範或加入片段';return false}
  try{
    if(!engineReady){
      deskAudio=new AudioContext({sampleRate:44100,latencyHint:'interactive'})
      engineReady=deskAudio.audioWorklet.addModule('platter.js?v=8').then(()=>{
        masterNode=new AudioWorkletNode(deskAudio,'bee-live-take',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]})
        masterNode.port.onmessage=captureMessage
        masterNode.connect(deskAudio.destination)
        channels.forEach((d,i)=>{
          d.node=new AudioWorkletNode(deskAudio,'bee-platter',{numberOfInputs:0,outputChannelCount:[1]})
          d.node.connect(masterNode)
          d.node.port.onmessage=({data})=>{
            if(!prepared)return
            Object.assign(d,data)
            if(i===0)displayDesk()
          }
        })
      })
    }
    await Promise.all([engineReady,deskAudio.resume()])
    if(arm)return true
    if(!prepared){
      channels.forEach((d,i)=>{
        const samples=lanePCM(i)
        d.length=samples.length
        d.first=Math.round(Math.min(0.001+d.length/44100,...timeline.filter(c=>c.lane===i).map(c=>c.offset))*44100)
        d.node.port.postMessage({samples,controls:deckSettings(i)},[samples.buffer])
        d.p=0
      })
      prepared=true
      el('master').hidden=false
    }
    return true
  }catch(e){el('trackStatus').textContent='即時播放失敗 · '+e.message;return false}
}
el('bounce').onclick=async()=>{
  if(!await readyDesk())return
  channels.forEach(d=>send(d,{seek:0,running:!!d.length,touch:false}))
}
el('pauseDecks').onclick=stopDesk
el('exportMix').onclick=e=>{
  const active=activeTracks()
  if(!active.length){e.preventDefault();el('trackStatus').textContent='沒有可匯出的片段';return}
  const n=Math.ceil(Math.max(...active.map(c=>c.offset+duration(c)))*44100)
  const buffer=new AudioBuffer({length:n,sampleRate:44100}),samples=buffer.getChannelData(0)
  for(let i=0;i<4;i++){
    const [h,m,l,gain]=deckSettings(i)
    if(!gain)continue
    const pcm=lanePCM(i),eq=toneFilter()
    for(let j=0;j<pcm.length;j++)samples[j]+=eq(pcm[j],h,m,l)*gain
  }
  const bytes=render([{file:{buffer},start:0,end:n/44100}],false,'clean',1,44100,false)
  if(mixURL)URL.revokeObjectURL(mixURL)
  mixURL=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
  el('exportMix').href=mixURL
}
window.addEventListener('pagehide',stopDesk)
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
decks.forEach((deck,i)=>{
  const name=i?'B':'A'
  deck.innerHTML='<div class="gauge"><b>DECK '+name+'　 VU</b><i></i></div><button class="disc" aria-label="轉盤 '+name+' 拖曳搓碟，點擊播放或暫停"><svg viewBox="0 0 100 100"><path d="M5 20 42 37 47 57 18 44ZM95 20 58 37 53 57 82 44ZM20 51 45 62 49 84ZM80 51 55 62 51 84Z"/></svg></button><div class="pads"></div>'
  const disc=deck.querySelector('.disc'),d=channels[i]
  disc.insertAdjacentHTML('afterend','<div class="transport"><button class="toggle">▶ 播放 '+name+'</button><time>0.00 s</time></div>')
  async function toggle(){
    if(!await readyDesk())return
    if(!d.length){el('trackStatus').textContent=name+' 軌尚無片段';return}
    const seek=d.p>=d.length||d.p===0?d.first:d.p
    send(d,{running:!d.running,seek,touch:false})
  }
  deck.querySelector('.toggle').onclick=toggle
  let hand,moved
  disc.onpointerdown=async e=>{
    if(hand)return
    disc.setPointerCapture(e.pointerId)
    moved=false
    const rect=disc.getBoundingClientRect()
    const h=hand={id:e.pointerId,x:e.clientX,y:e.clientY,cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,r:rect.width/2}
    if(!await readyDesk()||hand!==h||!d.length)return
    h.goal=d.p===0?d.first:d.p
    send(d,{touch:true,goal:h.goal})
  }
  disc.onpointermove=e=>{
    const h=hand
    if(!h||h.id!==e.pointerId||h.goal==null)return
    const dx=e.clientX-h.x,dy=e.clientY-h.y
    if(!moved&&Math.hypot(dx,dy)<3)return
    moved=true
    const x=h.x-h.cx,y=h.y-h.cy
    const arc=Math.atan2(x*dy-y*dx,x*(x+dx)+y*(y+dy))
    const delta=Math.hypot(x,y)<h.r*.45||Math.abs(arc)>1.5||Math.abs(y)<h.r*.22&&Math.abs(dx)>Math.abs(dy)*2?dx/h.r:arc
    h.goal=Math.min(d.length,Math.max(0,h.goal+delta*44100*1.8/(2*Math.PI)))
    send(d,{touch:true,goal:h.goal})
    h.x=e.clientX;h.y=e.clientY
  }
  disc.onlostpointercapture=e=>{
    if(hand?.id!==e.pointerId)return
    if(hand.goal!=null)send(d,{touch:false,seek:hand.goal})
    hand=null
  }
  disc.onclick=e=>{if(!moved||!e.detail)toggle()}
  for(let j=0;j<4;j++){
    const pad=document.createElement('button')
    pad.textContent='C'+(j+1)
    pad.title='跳至 '+name+' 軌第 '+(j+1)+' 段'
    pad.onclick=async()=>{
      const clip=timeline.filter(c=>c.lane===i).sort((a,b)=>a.offset-b.offset)[j]
      if(!clip){el('trackStatus').textContent='此定位鍵尚未對應片段';return}
      focusClip(timeline.indexOf(clip))
      if(await readyDesk())send(d,{seek:clip.offset*44100,running:true,touch:false})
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
      adjust()
    }
    input.ondblclick=()=>{input.value=0;input.oninput()}
    return input
  })
})
el('cross').oninput=adjust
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

// Keep live takes separate from timeline exports, including when clips change.
let masterNode,recording=false,takeChunks=[],takeFrames=0,takeCount=0
const recordKey=el('recordMix')
function liveWave(){
  const header=new DataView(new ArrayBuffer(44))
  const tag=(at,text)=>[...text].forEach((c,i)=>header.setUint8(at+i,c.charCodeAt()))
  const size=takeFrames*2,rate=deskAudio.sampleRate
  tag(0,'RIFF');tag(8,'WAVE');tag(12,'fmt ');tag(36,'data')
  for(const [at,value] of [[4,size+36],[16,16],[24,rate],[28,rate*2],[40,size]])
    header.setUint32(at,value,true)
  for(const [at,value] of [[20,1],[22,1],[32,2],[34,16]])header.setUint16(at,value,true)
  return new Blob([header,...takeChunks],{type:'audio/wav'})
}
function captureMessage({data}){
  if(data==='started'){
    recording=true
    takeFrames=0
    takeChunks=[]
    recordKey.disabled=false
    recordKey.textContent='■ 停止錄製'
    recordKey.setAttribute('aria-pressed','true')
    el('takeClock').textContent='00:00'
    el('takes').hidden=true
  }else if(data==='ended'){
    recording=false
    recordKey.disabled=false
    recordKey.textContent='● 現場錄製'
    recordKey.setAttribute('aria-pressed','false')
    if(takeFrames){
      const url=URL.createObjectURL(liveWave())
      const stamp=new Date().toLocaleTimeString('zh-TW',{hour12:false})
      const opt=new Option('TAKE '+(++takeCount)+' · '+stamp,url,true,true)
      opt.dataset.filename='bee-live-'+Date.now()+'.wav'
      el('takeList').add(opt)
      el('takeList').value=url
      el('takeList').onchange()
      el('takeClock').textContent=(takeFrames/deskAudio.sampleRate).toFixed(1)+' s'
    }
    takeChunks=[]
    el('takes').hidden=!takeCount
  }else{
    takeChunks.push(data)
    takeFrames+=data.length
    const sec=Math.floor(takeFrames/deskAudio.sampleRate)
    el('takeClock').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
}
recordKey.onclick=async()=>{
  recordKey.disabled=true
  if(recording){masterNode.port.postMessage('stop');return}
  if(!await readyDesk(true)){recordKey.disabled=false;return}
  masterNode.port.postMessage('start')
}
el('takeList').onchange=()=>{
  const opt=el('takeList').selectedOptions[0]
  el('takePlayer').src=el('takeSave').href=opt.value
  el('takeSave').download=opt.dataset.filename
}
el('takePlayer').onplay=stopDesk
