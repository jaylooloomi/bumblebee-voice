;(()=>{
  // Kokoro voice, speech speed, playback pitch ratio, studio filter, wet mix.
  const voices={
    tv:['af_sarah',1,1,'tv',.8], walkie:['am_eric',1.16,.94,'walkie',1],
    fm:['am_michael',.92,.93,'fm',1], am:['bm_george',1.03,1.05,'am',1],
    orbit:['bf_alice',.92,1.05,'orbit',.92], stadium:['am_puck',1.14,1,'stadium',1],
    shop:['af_bella',1.27,1.08,'fm',.65], weather:['af_nova',1.03,1.06,'clean',0],
    night:['af_nicole',.81,.96,'fm',.66], nature:['bf_emma',.86,.95,'clean',0],
    trailer:['am_onyx',.8,.83,'hall',.62], ad:['am_liam',1.18,1.15,'am',.65],
    pilot:['af_kore',1.25,.98,'walkie',.85], chief:['am_fenrir',1.08,.88,'stadium',.7],
    rescue:['am_echo',1.29,1.03,'phone',.88], tower:['af_alloy',.98,.97,'phone',.96],
    cab:['am_adam',1.18,.94,'tape',.69], sub:['bm_daniel',.88,.89,'orbit',.87],
    west:['am_santa',.84,.97,'tape',.93], boss:['bm_lewis',.86,.82,'fm',.97],
    sir:['bf_isabella',.93,1,'clean',0], panic:['af_jessica',1.3,1.16,'tremolo',.33],
    hero:['bm_fable',1.01,.95,'hall',.58], lab:['bf_lily',1.09,1.1,'chorus',.93],
    toon:['af_sky',1.1,1.32,'pixel',.22], rock:['am_fenrir',1.16,1.09,'chorus',.79],
    rap:['am_puck',1.28,.92,'fm',.92], market:['af_heart',.89,1.05,'tv',.93],
    metro:['af_aoede',.92,.96,'stadium',.75], auto:['af_river',1,1,'robot',.35]
  }
  async function synth(model,{line,id},steel){
    const tw=model===taiwan
    const [voice,speed,pitch,channel,wet,gain]=tw?twProfiles[id]:voices[id]
    const raw=await model.generate(line,{voice,speed,id})
    const rate=44100
    const frames=Math.ceil(raw.audio.length*rate/raw.sampling_rate/pitch*(tw?1.05:1))
    const ctx=new OfflineAudioContext(1,frames,rate)
    const node=ctx.createBufferSource()
    node.buffer=ctx.createBuffer(1,raw.audio.length,raw.sampling_rate)
    node.buffer.copyToChannel(raw.audio,0)
    node.playbackRate.value=pitch
    if(gain){
      const eq=ctx.createBiquadFilter()
      eq.type='highshelf'
      eq.frequency.value=1800
      eq.gain.value=gain
      node.connect(eq).connect(ctx.destination)
    }else node.connect(ctx.destination)
    if(tw){
      // Small pitch contours distinguish delivery without flattening lexical tones.
      const contour={
        stadium:[-90,70,155,90,-55],am:[45,15,-60],orbit:[65,0,30],
        rock:[-55,45,-35,80,-80],rap:[30,-55,45,-70,55,-45,20],panic:[0,80,-50,85,125],
        shop:[-40,30,85,20,90],lab:[-80,110,-90,75],sir:[50,10,-15,-70],
        west:[-50,30,-100],boss:[20,-30,-80],chief:[65,10,-110],hero:[-65,65,90,-25]
      }[id]
      if(contour)node.detune.setValueCurveAtTime(Float32Array.from(contour),0,frames/rate)
    }
    node.start()
    const buffer=await ctx.startRendering()
    return {tw,file:{buffer},start:0,end:buffer.duration,channel:steel?'steel':channel,wet:steel?1:wet}
  }
  const $=id=>document.getElementById(id)
  const line=$('line'),lang=$('lang'),go=$('go'),audio=document.querySelector('audio')
  const status=document.querySelector('output'),dialog=document.querySelector('dialog')
  const tr=landingText
  const names=new Map(stationsData.map(([id])=>[id,roleName(id)]))
  function portrait(id){
    const img=new Image()
    img.className='portrait'
    img.alt=''
    img.dataset.role=id
    img.src='icons/'+id+'.png'
    return img
  }
  let selected=[],previous,engine,taiwan,job
  for(const [id,name] of names){
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox'
    box.value=id
    const mark=document.createElement('span')
    mark.innerHTML='<svg viewBox="0 0 24 24"><path d="m5 12 5 5L19 7"/></svg>'
    label.append(box,mark,portrait(id),name)
    $('list').append(label)
  }
  const boxes=[...$('list').querySelectorAll('input')]
  $('roles').onclick=()=>{
    boxes.forEach(b=>b.checked=(selected.length?selected:picks[lang.value]).includes(b.value))
    count()
    dialog.showModal()
    $('list').scrollTop=0
  }
  function count(){
    const n=boxes.filter(b=>b.checked).length
    $('counter').textContent=n?tr('count',n):tr('empty')
  }
  $('list').onchange=count
  $('dismiss').onclick=()=>dialog.close()
  $('all').onclick=()=>{boxes.forEach(b=>b.checked=true);count()}
  dialog.querySelector('form').onsubmit=()=>{
    selected=boxes.filter(b=>b.checked).map(b=>b.value)
    if(selected.length===10&&selected.every(id=>picks[lang.value].includes(id)))selected=[]
    updateRoles()
  }
  function updateRoles(){
    $('roles').querySelector('span').textContent=selected.length===1?names.get(selected[0]):selected.length?tr('chosen',selected.length):$('shortlist').textContent
  }
  const ranks=voiceRanks
  const picks={en:ranks.en.slice(0,10),tw:ranks.tw.slice(0,10)}
  $('shortlist').onclick=()=>{
    boxes.forEach(b=>b.checked=picks[lang.value].includes(b.value))
    count()
  }
  // Retain renderers so switching UI language keeps the current playback or download state.
  let renderStatus,renderPhase
  function showStatus(render){
    renderStatus=render
    status.textContent=render()
  }
  function showPhase(render){
    renderPhase=render
    $('phase').textContent=render()
  }
  showStatus(()=>tr('prompt'))
  function assign(text,tw){
    const pool=selected.length?[...selected]:picks[tw?'tw':'en']
    let chunks=text.split(/(?<=[。！？、，；!?;])\s*|(?<=[.,])\s+/u).map(s=>s.trim()).filter(clean)
    if(tw)chunks=chunks.flatMap(s=>s.match(/.{1,36}/gu)).filter(clean)
    if(text==='I wish to stay with the boy.'&&pool.length>1)chunks=words.slice()
    if(chunks.length===1&&pool.length>1){
      const tokens=tw?[...new Intl.Segmenter('zh-TW',{granularity:'word'}).segment(text)].map(x=>x.segment):text.split(/\s+/)
      const count=Math.min(3,Math.max(1,Math.round(tokens.length/2)))
      chunks=[]
      for(let i=count;i;i--){
        const piece=tokens.splice(0,Math.ceil(tokens.length/i)).join(tw?'':' ')
        if(clean(piece))chunks.push(piece)
        else if(chunks.length)chunks[chunks.length-1]+=piece
      }
    }
    if(!chunks.length||chunks.length>12)throw new RangeError('length')
    let bag=[]
    return chunks.map(line=>{
      if(!bag.length)bag=pool.slice()
      const choices=bag.length>1?bag.filter(id=>id!==previous):bag
      const id=choices[Math.floor(Math.random()*choices.length)]
      previous=id
      bag.splice(bag.indexOf(id),1)
      return {id,line}
    })
  }
  for(let i=0;i<64;i++){
    const bar=document.createElement('i')
    bar.style.cssText='--beat:'+(.36+.31*Math.sin(i*1.28)**2)+'s;animation-delay:'+(-.13*i)+'s;height:'+(25+72*Math.cos(i*.28)**2)+'%'
    $('spectrum').append(bar)
  }
  function receiving(p){
    if(!job||job.signal.aborted||p.status!=='progress'||!(p.total>1e6))return
    const percent=Math.min(100,Math.floor(100*p.loaded/p.total))
    if(Number.isFinite(percent))showPhase(()=>percent===100?tr('init'):tr('loading')+percent+'%')
  }
  function state(busy){
    showPhase(()=>tr('scan'))
    $('castQueue').replaceChildren()
    document.body.classList.toggle('busy',busy)
    go.setAttribute('aria-label',busy?tr('stop'):tr('play'))
    for(const el of [line,lang,$('roles')])el.disabled=busy
  }
  let reroll=false,previewing=false
  async function quickListen(tw,signal){
    const preset=(tw?twPresets:presets)[1]
    current=preset.cast.map(([id],i)=>({id,line:(preset.words||words)[i]}))
    boundaries=current.map((_,i)=>preset.cuts[i]+[0,.205,.49][i])
    for(const part of current){
      const chip=document.createElement('span')
      chip.dataset.role=part.id
      chip.textContent=names.get(part.id)
      $('castQueue').append(chip)
    }
    showPhase(()=>tr('跨時空切台'))
    showStatus(()=>tr('tuning'))
    if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src)
    audio.src=$('save').href='../'+preset.preview
    signal.addEventListener('abort',()=>audio.pause(),{once:true})
    // Start within the click gesture. The short animation runs over playback.
    try{
      await audio.play()
      await new Promise(resolve=>setTimeout(resolve,520))
    }catch(err){
      if(err.name!=='NotAllowedError')throw err
      showStatus(()=>tr('跨時空切台')+' · '+tr('press'))
    }
    signal.throwIfAborted()
    $('result').hidden=false
  }
  document.querySelector('main form').onsubmit=async e=>{
    e.preventDefault()
    if(job){clearReceiver();job.abort();showStatus(()=>tr('stopping'));return}
    const tw=lang.value==='tw'
    const text=line.value.trim()||(tw?'全員注意，鎖定目標，出發！':'I wish to stay with the boy.')
    if(tw?/[a-z]/i.test(text):/[^\x20-\x7e’‘“”–—…]/.test(text)){
      showStatus(()=>tw?tr('useTw'):tr('useEn'))
      return
    }
    job=new AbortController()
    const {signal}=job
    clearReceiver()
    state(true)
    stopSample()
    audio.pause()
    $('result').hidden=true
    try{
      previewing=!reroll&&!selected.length&&text===line.placeholder
      if(previewing)return await quickListen(tw,signal)
      const parts=assign(text,tw)
      parts.forEach(({id})=>{
        const chip=document.createElement('span')
        chip.dataset.role=id
        chip.textContent=names.get(id)
        $('castQueue').append(chip)
      })
      if(tw&&!taiwan){
        showStatus(()=>tr('loadTw'))
        taiwan=await loadTaiwan(signal,receiving)
      }else if(!tw&&!engine){
        showStatus(()=>tr('loadEn'))
        const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm')
        signal.throwIfAborted()
        engine=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:receiving})
      }
      const path=[]
      for(const part of parts){
        signal.throwIfAborted()
        renderPhase=null
        $('phase').textContent='REC  '+(path.length+1)+' / '+parts.length
        const chips=$('castQueue')
        Array.from(chips.children).forEach((chip,i)=>chip.classList.toggle('on',i===path.length))
        chips.scrollLeft=chips.children[path.length].offsetLeft
        const index=path.length+1,total=parts.length,id=part.id
        showStatus(()=>tr('speaking')+index+' / '+total+'　'+names.get(id))
        path.push(await synth(tw?taiwan:engine,part,false))
      }
      signal.throwIfAborted()
      if(audio.src)URL.revokeObjectURL(audio.src)
      stopSample()
      alignRelay(path)
      audio.src=$('save').href=URL.createObjectURL(new Blob([render(path,true)],{type:'audio/wav'}))
      $('result').hidden=false
      current=parts
      boundaries=[]
      let at=0
      for(const p of path){boundaries.push(at);at+=p.end-p.start+tuneGap(boundaries.length-1)}
      showStatus(()=>parts.map(p=>names.get(p.id)).join(' → '))
      try{await audio.play()}catch{showStatus(()=>parts.map(p=>names.get(p.id)).join(' → ')+'　'+tr('press'))}
    }catch(err){
      const reason=err instanceof RangeError?err.message:''
      showStatus(()=>{
        if(signal.aborted)return tr('prompt')
        if(reason==='length')return tr('length')
        if(tw&&reason)return document.documentElement.lang==='zh-TW'?reason:tr('useTw')
        return tr('failed')
      })
    }finally{job=null;state(false)}
  }
  let current=[],boundaries=[]
  const example=new Audio()
  let target,cast=[],cuts=[],sampleParts=[]
  const icon='<svg viewBox="0 0 24 24"><use href="#play"/></svg>'
  const pause='<svg viewBox="0 0 24 24"><path d="M9 6v12m6-12v12" stroke-width="4"/></svg>'
  function stopSample(){
    if(sourcePlayer===example)clearReceiver()
    example.pause()
    if(target){
      target.setAttribute('aria-pressed','false')
      if(target.classList.contains('sample'))target.querySelector('svg').outerHTML=icon
    }
    target=null
    document.querySelectorAll('.active,.lit').forEach(n=>n.classList.remove('active','lit'))
  }
  function sample(button,src,people,times,ids,lines){
    if(job&&previewing)job.abort()
    const stop=target===button
    stopSample()
    if(stop)return
    audio.pause()
    clearReceiver()
    target=button
    target.setAttribute('aria-pressed','true')
    ;(target.closest('article')||target).classList.add('active')
    if(target.classList.contains('sample'))target.querySelector('svg').outerHTML=pause
    cast=people
    cuts=times
    sampleParts=ids.map((id,i)=>({id,line:lines[i]}))
    example.src='../'+src
    example.play().catch(e=>{
      if(e.name!=='AbortError'){stopSample();showStatus(()=>tr('playback'))}
    })
  }
  example.onended=stopSample
  for(const [file,times] of [
    ['tuning',[0,.885,2.16]],
    ['snap',[0,.735,1.78]],
    ['sweep',[0,.656,1.622]],
    ['drift',[0,.628,1.566]]
  ]){
    const card=document.createElement('article')
    card.innerHTML='<button class="sample">'+icon+'</button><p></p><small></small>'
    card.dataset.effect=file==='tuning'?'dial':file
    const button=card.querySelector('button')
    button.onclick=()=>sample(button,'fusion/'+file+'.wav',[],times,presets[0].cast.map(c=>c[0]),words)
    $('takes').append(card)
  }
  function examples(){
    stopSample()
    const tw=lang.value==='tw'
    const quote=tw?'全員注意，鎖定目標，出發！':'I wish to stay with the boy.'
    if(!line.value.trim()||['全員注意，鎖定目標，出發！','I wish to stay with the boy.'].includes(line.value))line.value=quote
    line.placeholder=quote
    $('language').textContent=tr(lang.value)
    $('sampleLang').textContent=tr(lang.value).toUpperCase()
    $('ranking').replaceChildren()
    ranks[lang.value].forEach((id,index)=>{
      const button=document.createElement('button')
      button.innerHTML=icon+String(index+1).padStart(2,'0')+'　'+names.get(id)+(picks[lang.value].includes(id)?' ★':'')
      button.prepend(portrait(id))
      button.onclick=()=>sample(button,(tw?'tw-':'')+id+'.wav',[button],[0],[id],[quote])
      $('ranking').append(button)
    })
    $('examples').replaceChildren()
    const bank=tw?twPresets:presets
    for(const p of [bank[1],bank[0],{name:'鋼芯真聲',preview:tw?'tw-steel.wav':'steel.wav',cast:tw?bank[0].cast:[stationsData[2]],cuts:tw?bank[0].cuts:[0]}]){
      const card=document.createElement('article')
      card.innerHTML='<button class="sample">'+icon+tr(p.name)+'</button><p>'+quote+'</p><div></div>'
      const buttons=p.cast.map(([id,name])=>{
        const b=document.createElement('button')
        b.append(portrait(id),names.get(id))
        b.onclick=()=>sample(b,(tw?'tw-':'')+id+'.wav',[b],[0],[id],[quote])
        card.querySelector('div').append(b)
        return b
      })
      const main=card.querySelector('.sample')
      main.dataset.preset=p.name
      main.onclick=()=>sample(main,p.preview,buttons,p.cuts.slice(0,buttons.length).map((v,i)=>v+(p.name==='鋼芯真聲'?0:[0,.205,.49][i])),p.cast.map(c=>c[0]),buttons.length===1?[quote]:tw?twWords:words)
      $('examples').append(card)
    }
  }
  lang.onchange=()=>{
    audio.pause()
    clearReceiver()
    $('result').hidden=true
    showStatus(()=>tr('prompt'))
    examples()
  }
  line.onfocus=()=>{if(line.value===line.placeholder)line.select()}
  // Use the media clock so seeking, playback rate and buffering stay in sync.
  const receiver=$('receiver')
  let frame,lastKey='',sourcePlayer
  function clearReceiver(){
    cancelAnimationFrame(frame)
    receiver.hidden=true
    sourcePlayer=null
    lastKey=''
    status.hidden=false
    document.body.classList.remove('receiving')
  }
  function syncReceiver(player){
    if(player!==sourcePlayer)return
    cancelAnimationFrame(frame)
    const demo=player===example
    const starts=demo?cuts:boundaries
    const idx=Math.max(0,starts.filter(t=>player.currentTime>=t).length-1)
    const part=demo?sampleParts[idx]:current[idx]
    if(!part)return
    const key=idx+':'+part.id
    if(key!==lastKey){
      const face=portrait(part.id)
      $('rxFace').replaceChildren(face)
      $('rxName').textContent=names.get(part.id)
      $('rxLine').textContent=part.line
      $('rxChannel').textContent='CH '+String(idx+1).padStart(2,'0')+' / '+String(starts.length).padStart(2,'0')
      if(demo)cast.forEach((el,k)=>el.classList.toggle('lit',k===idx))
      lastKey=key
    }
    const t=player.currentTime
    const tuning=!player.paused&&((idx>0&&t-starts[idx]<.09)||starts[idx+1]-t<.13)
    receiver.classList.toggle('tuning',tuning)
    $('rxState').textContent=player.paused?'PAUSE':tuning?'TUNING':'ON AIR'
    receiver.classList.toggle('paused',player.paused)
    if(!player.paused)frame=requestAnimationFrame(()=>syncReceiver(player))
  }
  function showReceiver(player){
    clearReceiver()
    sourcePlayer=player
    receiver.hidden=false
    receiver.classList.toggle('floating',player===example)
    if(player===audio){
      status.hidden=true
      document.body.classList.add('receiving')
    }
    syncReceiver(player)
  }
  audio.onplay=()=>{stopSample();document.body.classList.add('speaking');showReceiver(audio)}
  audio.onpause=()=>{document.body.classList.remove('speaking');syncReceiver(audio)}
  audio.onseeked=()=>syncReceiver(audio)
  audio.onended=()=>{
    if(sourcePlayer===audio)clearReceiver()
    showStatus(()=>(previewing?tr('跨時空切台')+' · ':'')+current.map(p=>names.get(p.id)).join(' → '))
  }
  example.onplay=()=>showReceiver(example)
  function refreshLanguage(){
    for(const id of names.keys())names.set(id,roleName(id))
    boxes.forEach(box=>box.parentNode.lastChild.data=names.get(box.value))
    updateRoles()
    count()
    go.setAttribute('aria-label',tr(job?'stop':'play'))
    $('takes').querySelectorAll('article').forEach(card=>{
      const key=card.dataset.effect
      const button=card.querySelector('button')
      if(button.lastChild.nodeType!==3)button.append('')
      button.lastChild.data=tr(key)
      card.querySelector('p').textContent=tr(key+'Info')
      card.querySelector('small').textContent=presets[0].cast.map(([id])=>names.get(id)).join(' → ')
    })
    $('ranking').querySelectorAll('button').forEach((button,i)=>{
      const id=ranks[lang.value][i]
      button.lastChild.data=String(i+1).padStart(2,'0')+'　'+names.get(id)+(picks[lang.value].includes(id)?' ★':'')
    })
    $('examples').querySelectorAll('button').forEach(button=>{
      const preset=button.dataset.preset
      button.lastChild.data=preset?tr(preset):names.get(button.querySelector('img').dataset.role)
    })
    $('castQueue').querySelectorAll('[data-role]').forEach(el=>el.textContent=names.get(el.dataset.role))
    const face=$('rxFace').querySelector('img')
    if(face)$('rxName').textContent=names.get(face.dataset.role)
    if(renderStatus)status.textContent=renderStatus()
    if(renderPhase)$('phase').textContent=renderPhase()
  }
  examples()
  refreshLanguage()
  document.addEventListener('landinglocale',refreshLanguage)
  $('again').onclick=()=>{reroll=true;try{line.form.requestSubmit()}finally{reroll=false}}
  $('share').onclick=async()=>{
    const file=new File([await (await fetch(audio.src)).blob()],'voice-fm-bee.wav',{type:'audio/wav'})
    try{
      if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]})
      else{ $('save').click();showStatus(()=>tr('downloaded') )}
    }catch(e){if(e.name!=='AbortError')showStatus(()=>tr('share'))}
  }
})()
// Irregular station hunting, with a short trace on occasional lock-on.
;(()=>{
  const needle=document.querySelector('#needle'),canvas=document.querySelector('#trace')
  const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let width,height,x=.49,target=.49,next=0,frame=0,last=0,pulse=-5000,due=2400
  function resize(){
    const scale=Math.min(devicePixelRatio,2)
    width=canvas.clientWidth;height=canvas.clientHeight
    canvas.width=width*scale;canvas.height=height*scale
    ctx.setTransform(scale,0,0,scale,0,0)
    needle.style.transform='translateX('+width*x+'px)'
  }
  function draw(t){
    const fast=document.body.classList.contains('busy')
    const active=document.body.classList.contains('speaking')||document.querySelector('article.active')
    if(t>=next){
      target=Math.random()<.5?Math.min(.91,Math.max(.09,x+(Math.random()-.5)*.17)):.09+Math.random()*.82
      next=t+(fast?180:active?440:800)+Math.random()*(fast?250:active?560:1400)
      if(t>due){pulse=t;due=t+3000+Math.random()*5200}
    }
    x+=(target-x)*(1-Math.exp(-Math.min(t-last,80)/(fast?68:170)))
    last=t
    needle.style.transform='translateX('+(width*x+Math.sin(t/61)*1.3)+'px)'
    ctx.clearRect(0,0,width,height)
    const phase=(t-pulse)/1100
    if(phase>=0&&phase<1){
      ctx.beginPath()
      const center=x*width+phase*120-60
      for(let i=-75;i<=75;i++){
        const y=height/2+Math.sin(i*.37)*Math.exp(-Math.abs(i)/12)*21
        ctx.lineTo(center+i,y)
      }
      ctx.strokeStyle='rgba(255,193,68,'+Math.sin(phase*Math.PI)+')'
      ctx.lineWidth=1.6;ctx.stroke()
    }
    frame=requestAnimationFrame(draw)
  }
  function sync(){
    cancelAnimationFrame(frame);resize()
    if(!reduce.matches&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  new ResizeObserver(resize).observe(canvas)
  reduce.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
})()
if(location.hash==='#voices')document.getElementById('voices').open=true

document.querySelector('a[href="#voices"]').onclick=()=>document.getElementById('voices').open=true
