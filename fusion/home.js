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
  async function synth(model,{line,id,speed:pace=1},steel){
    const tw=model===taiwan
    const [voice,speed,pitch,channel,wet,gain]=tw?twProfiles[id]:voices[id]
    const raw=await model.generate(line,{voice,speed:speed*pace,id,pace})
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
    return {id,tw,file:{buffer},start:0,end:buffer.duration,channel:steel?'steel':channel,wet:steel?1:wet}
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
  const mode=$('mode')
  let playMode=mode.value,liveTransitions=[],sampleTransitions=[]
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
    for(const el of [line,lang,mode,$('roles')])el.disabled=busy
  }
  let reroll=false,previewing=false
  async function quickListen(tw,signal){
    const preset=radioDemos[lang.value][playMode]
    current=preset.ids.map((id,i)=>({id,line:(tw?twWords:words)[i]}))
    boundaries=preset.cuts
    liveTransitions=preset.transitions
    for(const part of current){
      const chip=document.createElement('span')
      chip.dataset.role=part.id
      chip.textContent=names.get(part.id)
      $('castQueue').append(chip)
    }
    showPhase(()=>tr(playMode))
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
      showStatus(()=>tr(playMode)+' · '+tr('press'))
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
      playMode=mode.value
      previewing=!reroll&&!selected.length&&text===line.placeholder
      if(previewing)return await quickListen(tw,signal)
      const {parts,mood}=directPerformance(text,tw,selected.length?selected:picks[lang.value],previous,playMode)
      previous=parts.at(-1).id
      parts.forEach(({id})=>{
        const chip=document.createElement('span')
        chip.dataset.role=id
        chip.textContent=names.get(id)
        $('castQueue').append(chip)
      })
      const finale=await stadiumFinale(parts,tw,playMode,signal)
      if(tw&&!taiwan&&(!finale||parts.length>1)){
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
        path.push(finale&&part===parts.at(-1)?finale:await synth(tw?taiwan:engine,part,false))
      }
      signal.throwIfAborted()
      if(audio.src)URL.revokeObjectURL(audio.src)
      stopSample()
      alignRelay(path)
      const mix=cinema(path,{mode:playMode,mood})
      audio.src=$('save').href=URL.createObjectURL(new Blob([mix.wav],{type:'audio/wav'}))
      $('result').hidden=false
      current=parts
      boundaries=mix.boundaries
      liveTransitions=mix.transitions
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
  function sample(button,src,people,times,ids,lines,transitions=[]){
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
    sampleTransitions=transitions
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
    for(const p of Object.values(radioDemos[lang.value])){
      const card=document.createElement('article')
      card.innerHTML='<button class="sample">'+icon+tr(p.name)+'</button><p>'+quote+'</p><div></div>'
      const buttons=p.ids.map(id=>{
        const b=document.createElement('button')
        b.append(portrait(id),names.get(id))
        b.onclick=()=>sample(b,(tw?'tw-':'')+id+'.wav',[b],[0],[id],[quote])
        card.querySelector('div').append(b)
        return b
      })
      const main=card.querySelector('.sample')
      main.dataset.preset=p.name
      main.onclick=()=>sample(main,p.preview,buttons,p.cuts,p.ids,tw?twWords:words,p.transitions)
      $('examples').append(card)
    }
  }
  mode.onchange=lang.onchange=()=>{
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
    resetSignal()
  }
  // Analyze a copy of the WAV. Native playback never depends on a running
  // AudioContext, including when mobile browsers suspend background tabs.
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const bars=[...receiver.querySelectorAll('.meter i')]
  const channels=[...names.keys()]
  const hero=document.querySelector('.hero')
  const frequencies=channels.map((_,i)=>88.4+((i*73)%193)/10)
  const station=id=>frequencies[channels.indexOf(id)]??98
  const levels=new Float32Array(5)
  const poles=[220,610,1600,3800].map(hz=>1-Math.exp(-2*Math.PI*hz/16000))
  const filter=new Float32Array(4)
  let decoder,pcm,loadedURL='',loading,frequency=null
  async function readSignal(player){
    const url=player.src
    if(loadedURL===url)return
    loading?.abort()
    pcm=null
    const request=loading=new AbortController()
    loadedURL=url
    try{
      decoder??=new OfflineAudioContext(1,1,16000)
      const response=await fetch(url,{cache:'force-cache',signal:request.signal})
      const buffer=await decoder.decodeAudioData(await response.arrayBuffer())
      if(!request.signal.aborted)pcm=buffer.getChannelData(0)
    }catch{
      // The audio controls remain usable even if visualization is unsupported.
      if(!request.signal.aborted)loadedURL=''
    }
  }
  function resetSignal(){
    frequency=null
    hero.style.removeProperty('--voice')
    $('rxFace').style.removeProperty('--scan')
    receiver.classList.remove('tuning')
  }
  function spectrum(player){
    // Five-band RMS over the previous 32 ms, time-locked even on seeks.
    levels.fill(0)
    if(pcm&&!player.paused){
      filter.fill(0)
      const end=Math.min(pcm.length,Math.round(player.currentTime*16000))
      for(let i=Math.max(0,end-512);i<end;i++){
        let low=0
        for(let j=0;j<poles.length;j++){
          filter[j]+=(pcm[i]-filter[j])*poles[j]
          levels[j]+=(filter[j]-low)**2
          low=filter[j]
        }
        levels[4]+=(pcm[i]-low)**2
      }
    }
    let peak=0
    for(let j=0;j<levels.length;j++){
      const level=Math.min(1,Math.log1p((32+j*14)*Math.sqrt(levels[j]/512))/2.6)
      peak=Math.max(peak,level)
      bars[j].style.transform='scaleY('+(.09+.91*level).toFixed(2)+')'
    }
    hero.style.setProperty('--voice',peak.toFixed(2))
  }
  function showSignal(player,parts,starts,transitions,idx){
    const t=player.currentTime
    let tuning=false,ghost=''
    frequency=station(parts[idx].id)
    if(!player.paused){
      for(let i=0;i<starts.length-1;i++){
        const cut=starts[i+1]
        const start=transitions[i]?.start??cut-.13
        const end=transitions[i]?.end??cut+.09
        if(t<start||t>=end)continue
        tuning=true
        if(!reduceMotion.matches&&t<cut){
          const u=(t-start)/(cut-start)
          const from=station(parts[i].id)
          frequency=from+(station(parts[i+1].id)-from)*u*u*(3-2*u)
          ghost=channels[(Math.floor((t-start)*16)+i*7+3)%channels.length]
        }
        break
      }
    }
    $('rxFace').style.setProperty('--scan',ghost?'url("icons/'+ghost+'.png")':'')
    receiver.classList.toggle('tuning',tuning)
    const state=player.paused?'PAUSE':tuning?'TUNING':'ON AIR'
    const channel='FM '+frequency.toFixed(1)+' · '+(tuning?'▂▃':'▂▃▅▇')
    if($('rxState').textContent!==state)$('rxState').textContent=state
    if($('rxChannel').textContent!==channel)$('rxChannel').textContent=channel
    if(!reduceMotion.matches)spectrum(player)
  }
  function syncReceiver(player){
    if(player!==sourcePlayer)return
    cancelAnimationFrame(frame)
    const demo=player===example
    const starts=demo?cuts:boundaries
    const idx=Math.max(0,starts.filter(t=>player.currentTime>=t).length-1)
    const parts=demo?sampleParts:current
    const part=parts[idx]
    if(!part)return
    const key=idx+':'+part.id
    if(key!==lastKey){
      const face=portrait(part.id)
      $('rxFace').replaceChildren(face)
      $('rxName').textContent=names.get(part.id)
      $('rxLine').textContent=part.line
      if(demo)cast.forEach((el,k)=>el.classList.toggle('lit',k===idx))
      lastKey=key
    }
    showSignal(player,parts,starts,demo?sampleTransitions:liveTransitions,idx)
    receiver.classList.toggle('paused',player.paused)
    if(!player.paused)frame=requestAnimationFrame(()=>syncReceiver(player))
  }
  function showReceiver(player){
    clearReceiver()
    sourcePlayer=player
    if(!reduceMotion.matches)readSignal(player)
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
    showStatus(()=>(previewing?tr(playMode)+' · ':'')+current.map(p=>names.get(p.id)).join(' → '))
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
// Follow the selected station while playing and return to hunting when idle.
;(()=>{
  const needle=document.querySelector('#needle'),canvas=document.querySelector('#trace')
  const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let width,height,x=.49,target=.49,next=0,frame=0,last=0,pulse=-5000,due=2400
  let left,right
  function resize(){
    const scale=Math.min(devicePixelRatio,2)
    width=canvas.clientWidth;height=canvas.clientHeight
    const ticks=canvas.parentElement.querySelectorAll('span')
    const center=el=>el.offsetLeft+el.offsetWidth/2
    left=center(ticks[0]);right=center(ticks[ticks.length-1])
    canvas.width=width*scale;canvas.height=height*scale
    ctx.setTransform(scale,0,0,scale,0,0)
    needle.style.transform='translateX('+width*x+'px)'
  }
  function draw(t){
    const fast=document.body.classList.contains('busy')
    const active=document.body.classList.contains('speaking')||document.querySelector('article.active')
    if(frequency!==null){
      x=target=(left+(right-left)*(frequency-88)/20)/width
      next=t+450
      pulse=-5000
    }else if(t>=next){
      target=Math.random()<.5?Math.min(.91,Math.max(.09,x+(Math.random()-.5)*.17)):.09+Math.random()*.82
      next=t+(fast?180:active?440:800)+Math.random()*(fast?250:active?560:1400)
      if(t>due){pulse=t;due=t+3000+Math.random()*5200}
    }
    x+=(target-x)*(1-Math.exp(-Math.min(t-last,80)/(fast?68:170)))
    last=t
    needle.style.transform='translateX('+(width*x+(frequency===null?Math.sin(t/61)*1.3:0))+'px)'
    ctx.clearRect(0,0,width,height)
    if(frequency!==null&&pcm&&!sourcePlayer.paused){
      const at=Math.floor(sourcePlayer.currentTime*16000)
      ctx.beginPath()
      for(let i=-70;i<=70;i++)ctx.lineTo(width*x+i,height/2+20*(pcm[at+i-70]||0))
      ctx.strokeStyle='#ffce69';ctx.lineWidth=1.2;ctx.stroke()
    }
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
})()
if(location.hash==='#voices')document.getElementById('voices').open=true

document.querySelector('a[href="#voices"]').onclick=()=>document.getElementById('voices').open=true
