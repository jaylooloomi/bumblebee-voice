;(()=>{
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
    img.src='../assets/images/icons/'+id+'.png'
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
    updatePanel()
    updateGo()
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
  // Kokoro's importer and model loader cannot be aborted. Share the pending
  // load, detach cancelled consumers, and only report to the active waiter.
  let englishLoad,waitingForEnglish
  async function loadEnglish(signal){
    const mod=await interruptible(import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm'),signal)
    signal.throwIfAborted()
    waitingForEnglish=signal
    try{
      englishLoad??=mod.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
        dtype:'q8',device:'wasm',
        progress_callback:p=>{if(waitingForEnglish===job?.signal&&job)receiving(p)}
      }).catch(err=>{englishLoad=null;throw err})
      return await interruptible(englishLoad,signal)
    }finally{waitingForEnglish=null}
  }
  function interruptible(task,signal){
    signal.throwIfAborted()
    return new Promise((resolve,reject)=>{
      const cancel=()=>reject(signal.reason)
      signal.addEventListener('abort',cancel,{once:true})
      task.then(resolve,reject).finally(()=>signal.removeEventListener('abort',cancel))
    })
  }
  let recordedKey
  const inputKey=()=>JSON.stringify([line.value.trim(),lang.value,mode.value,selected])
  function action(){
    if(job)return 'stop'
    if(!reroll&&!$('result').hidden&&recordedKey===inputKey()){
      if(!audio.paused)return 'pause'
      return audio.ended?'replay':'resume'
    }
    return 'play'
  }
  function updateGo(){
    const key=action()
    go.setAttribute('aria-label',tr(key))
    go.dataset.action=key
    go.querySelector('use').setAttribute('href',key==='pause'?'#pausePlayback':'#play')
  }
  line.addEventListener('input',()=>{updateGo();updatePanel()})
  function state(busy){
    showPhase(()=>tr('scan'))
    $('castQueue').replaceChildren()
    document.body.classList.toggle('busy',busy)
    updateGo()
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
    const control=action()
    if(control==='pause'){audio.pause();return}
    if(control==='resume'||control==='replay'){
      try{await audio.play()}catch{clearReceiver();showStatus(()=>tr('playback'))}
      return
    }
    const tw=lang.value==='tw'
    const text=line.value.trim()||(tw?'全員注意，鎖定目標，出發！':'I wish to stay with the boy.')
    if(tw?/[a-z]/i.test(text):/[^\x20-\x7e’‘“”–—…]/.test(text)){
      audio.pause()
      clearReceiver()
      showStatus(()=>tw?tr('useTw'):tr('useEn'))
      return
    }
    // Keep the existing take intact until synthesis and mixing both succeed.
    const restore=!$('result').hidden&&recordedKey===inputKey()
    const wasPreview=previewing
    markSolo()
    panel.hidden=true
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
      if(previewing){
        resetPanel()
        recordedKey=inputKey()
        fromDemo=true
        sessionMood=tw?'military':'neutral'
        sessionSeed=playMode==='chaos'?9:playMode==='vintage'?900:42
        await quickListen(tw,signal)
        remember(snapshot(),true)
        return
      }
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
        engine=await loadEnglish(signal)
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
        path.push(finale&&part===parts.at(-1)?finale:await interruptible(performLine(tw?taiwan:engine,part,tw),signal))
      }
      signal.throwIfAborted()
      stopSample()
      installMix(parts,path,mood,Math.floor(Math.random()*4294967296),true)
      recordedKey=inputKey()
      locked.clear()
      list.replaceChildren()
      fromDemo=false
      try{await audio.play()}catch{showStatus(()=>parts.map(p=>names.get(p.id)).join(' → ')+'　'+tr('press'))}
    }catch(err){
      if(restore&&!previewing){
        $('result').hidden=false
        previewing=wasPreview
      }
      const reason=err instanceof RangeError?err.message:''
      showStatus(()=>{
        if(signal.aborted)return tr('prompt')
        if(reason==='length')return tr('length')
        if(tw&&reason)return document.documentElement.lang==='zh-TW'?reason:tr('useTw')
        return tr('failed')
      })
    }finally{job=null;state(false);updatePanel()}
  }
  let current=[],boundaries=[]
  const example=new Audio()
  let target,cast=[],cuts=[],sampleParts=[]
  const icon='<svg viewBox="0 0 24 24"><use href="#play"/></svg>'
  const pause='<svg viewBox="0 0 24 24"><path d="M9 6v12m6-12v12" stroke-width="4"/></svg>'
  // One editing session belongs to the exact text, voice pool and mode.
  const panel=$('segments'),list=$('segmentList')
  const locked=new Set()
  let stems=null,sessionMood,sessionSeed,fromDemo=false,solo=-1,stopAt=Infinity
  const lockIcon=open=>'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0'+(open?'':'v3')+'M12 14v3"/></svg>'
  // Keep exact mixes for undo: rerendering can change radio noise.
  let history=[],cursor=-1,looping=false
  const toolbar=panel.querySelector('.editBar')
  const [undo,redo,reset,srt]=toolbar.children
  function snapshot(blob=null){
    return {parts:current,stems,boundaries,liveTransitions,blob,url:blob?null:audio.src}
  }
  function remember(take,fresh=false){
    if(fresh){history=[];cursor=-1}
    history.splice(cursor+1)
    history.push(take)
    if(history.length>11)history.splice(1,1) // Pin the initial take.
    cursor=history.length-1
  }
  function restoreTake(index){
    if(job||!history[index])return
    stopSample()
    audio.pause()
    clearReceiver()
    markSolo()
    const take=history[index]
    if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src)
    audio.src=$('save').href=take.url||URL.createObjectURL(take.blob)
    current=take.parts
    stems=take.stems
    boundaries=take.boundaries
    liveTransitions=take.liveTransitions
    cursor=index
    showStatus(()=>current.map(p=>names.get(p.id)).join(' → '))
    updatePanel()
  }
  undo.onclick=()=>restoreTake(cursor-1)
  redo.onclick=()=>restoreTake(cursor+1)
  reset.onclick=()=>{
    // Reset is an edit too, so one undo recovers the previous mix.
    const first=history[0]
    remember(first)
    restoreTake(cursor)
  }
  srt.onclick=()=>exportSrt(current,boundaries,audio.duration)
  audio.addEventListener('loadedmetadata',()=>{srt.disabled=!Number.isFinite(audio.duration)})
  function addTools(row,i){
    const tools=document.createElement('details')
    tools.className='tools'
    tools.innerHTML='<summary></summary><div><select class="voice"></select><button type="button" class="loop"></button><button type="button" class="clip">WAV</button><label><span></span><select class="gain"></select></label><label><span></span><select class="gap"></select></label></div>'
    row.append(tools)
    const find=key=>tools.querySelector('.'+key)
    find('voice').onchange=e=>remix([i],{voice:e.target.value})
    find('loop').onclick=()=>listenTo(i,true)
    find('clip').onclick=async()=>{
      try{await exportClip(audio.src,boundaries[i],boundaries[i+1],i)}
      catch{audio.pause();clearReceiver();showStatus(()=>tr('failed'))}
    }
    for(const key of ['gain','gap']){
      const select=find(key)
      for(const n of key==='gain'?[.5,.75,1,1.25,1.5]:[0,.25,.5,1]){
        select.add(new Option(key==='gain'?n*100+'%':n*1000+' ms',String(n)))
      }
      select.onchange=()=>remix([i],{[key]:Number(select.value)})
    }
  }
  function refreshTools(row,i,part){
    const find=key=>row.querySelector('.'+key)
    const ms=Math.round(boundaries[i]*1000)
    const stamp=Math.floor(ms/60000)+':'+(ms%60000/1000).toFixed(3).padStart(6,'0')
    row.querySelector('summary').textContent=stamp+' · '+tr('edit')
    const voice=find('voice')
    const ids=fromDemo?presets.map(p=>p.cast[i][0]):selected.length?selected:picks[lang.value]
    voice.replaceChildren(...ids.map(id=>new Option(names.get(id),id,false,id===part.id)))
    voice.setAttribute('aria-label',tr('voiceChoice'))
    voice.disabled=locked.has(i)||ids.length===1
    find('loop').textContent=tr('loop')
    find('loop').setAttribute('aria-pressed',looping&&solo===i)
    for(const key of ['gain','gap']){
      const select=find(key)
      select.previousElementSibling.textContent=tr(key)
      select.value=String(part[key]??(key==='gain'?1:0))
      select.disabled=locked.has(i)
    }
    find('gap').parentNode.hidden=i===current.length-1
  }
  let cutTimer
  function markSolo(index=-1,repeat=false){
    looping=repeat
    Array.from(list.children).forEach((row,i)=>row.querySelector('.loop').setAttribute('aria-pressed',repeat&&index===i))
    clearTimeout(cutTimer)
    solo=index
    stopAt=index<0?Infinity:(boundaries[index+1]??Infinity)-.035
    Array.from(list.children).forEach((row,i)=>row.querySelector('.listen').setAttribute('aria-pressed',i===solo))
  }
  function stopAtCut(){
    if(solo>=0&&audio.currentTime>=stopAt){
      if(looping){audio.currentTime=boundaries[solo];return}
      audio.pause()
      markSolo()
    }
  }
  // Animation frames can stall while a model is compiling or the tab is hidden.
  function scheduleCut(){
    clearTimeout(cutTimer)
    if(looping&&solo===current.length-1&&Number.isFinite(audio.duration))stopAt=audio.duration-.035
    if(audio.paused||solo<0||!Number.isFinite(stopAt))return
    stopAtCut()
    if(solo>=0)cutTimer=setTimeout(scheduleCut,Math.max(8,(stopAt-audio.currentTime)*1000/audio.playbackRate))
  }
  for(const event of ['playing','seeked','ratechange'])audio.addEventListener(event,scheduleCut)
  audio.addEventListener('timeupdate',stopAtCut)
  audio.addEventListener('pause',()=>{if(audio.paused)markSolo()})
  async function listenTo(i,repeat=false){
    if(job)return
    if(solo===i&&repeat===looping&&!audio.paused){audio.pause();return}
    stopSample()
    markSolo(i,repeat)
    audio.currentTime=boundaries[i]
    try{await audio.play()}catch(err){
      if(err.name==='AbortError')return
      markSolo()
      clearReceiver()
      showStatus(()=>tr('playback'))
    }
  }
  function labelButton(button,key,part){
    button.title=tr(key)+' · '+names.get(part.id)
    button.setAttribute('aria-label',button.title+' · '+part.line)
  }
  function updatePanel(){
    panel.hidden=$('result').hidden||recordedKey!==inputKey()
    if(panel.hidden){$('again').disabled=false;return}
    panel.querySelector('summary').textContent=tr('segments')
    undo.textContent=tr('undo')
    redo.textContent=tr('redo')
    reset.textContent=tr('resetMix')
    undo.disabled=cursor<=0
    reset.disabled=history[cursor]===history[0]
    redo.disabled=cursor>=history.length-1
    srt.disabled=!Number.isFinite(audio.duration)
    const all=locked.size===current.length
    $('again').disabled=all
    $('again').title=all?tr('lockedAll'):''
    current.forEach((part,i)=>{
      let row=list.children[i]
      if(!row){
        row=document.createElement('div')
        row.className='segment'
        row.innerHTML='<button type="button" class="listen"><span><b></b><small></small></span></button><button type="button" class="lock"></button><button type="button" class="replace"><svg viewBox="0 0 24 24"><use href="#shuffle"/></svg></button>'
        row.querySelector('.listen').onclick=()=>listenTo(i)
        row.querySelector('.lock').onclick=()=>{
          if(locked.has(i))locked.delete(i)
          else locked.add(i)
          updatePanel()
        }
        row.querySelector('.replace').onclick=()=>remix([i])
        addTools(row,i)
        list.append(row)
      }
      refreshTools(row,i,part)
      const [listen,lock,replace]=row.children
      if(row.dataset.role!==part.id){
        row.dataset.role=part.id
        listen.querySelector('img')?.remove()
        listen.prepend(portrait(part.id))
      }
      listen.querySelector('b').textContent=names.get(part.id)
      listen.querySelector('small').textContent=part.line
      listen.setAttribute('aria-pressed',solo===i)
      lock.setAttribute('aria-pressed',locked.has(i))
      lock.innerHTML=lockIcon(!locked.has(i))
      replace.disabled=locked.has(i)||selected.length===1
      labelButton(listen,'listen',part)
      labelButton(lock,locked.has(i)?'unlock':'lock',part)
      labelButton(replace,selected.length===1?'noAlternative':'replace',part)
    })
  }
  function resetPanel(){
    locked.clear()
    history=[]
    cursor=-1
    stems=null
    panel.open=false
    panel.hidden=true
    list.replaceChildren()
    $('again').disabled=false
    markSolo()
  }
  function installMix(parts,path,mood,seed=sessionSeed,fresh=false){
    const clips=path.map((c,i)=>({...c,gain:parts[i].gain,gap:parts[i].gap}))
    alignRelay(clips)
    const mix=cinema(clips,{mode:playMode,mood,seed})
    sessionSeed=seed
    const blob=new Blob([mix.wav],{type:'audio/wav'})
    const url=URL.createObjectURL(blob)
    if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src)
    audio.src=$('save').href=url
    stems=path
    sessionMood=mood
    current=parts
    boundaries=mix.boundaries
    liveTransitions=mix.transitions
    remember(snapshot(blob),fresh)
    $('result').hidden=false
    showStatus(()=>parts.map(p=>names.get(p.id)).join(' → '))
  }
  async function remix(indices,edit={}){
    if(job||recordedKey!==inputKey()||!indices.length)return
    const tw=lang.value==='tw'
    job=new AbortController()
    const {signal}=job
    audio.pause()
    stopSample()
    clearReceiver()
    markSolo()
    state(true)
    $('result').hidden=panel.hidden=true
    const parts=current.slice()
    try{
      const next=(stems||await demoStems(lang.value,playMode,signal)).slice()
      for(const i of indices){
        signal.throwIfAborted()
        if(locked.has(i))continue
        const old=parts[i]
        if('gain' in edit||'gap' in edit){
          parts[i]={...old,...edit}
          continue
        }
        showStatus(()=>tr('speaking')+(i+1)+' / '+parts.length)
        if(fromDemo){
          const clip=await alternateStem(lang.value,i,old.id,edit.voice?[edit.voice]:null,signal)
          if(!clip)throw new RangeError('noAlternative')
          next[i]=clip
          parts[i]={...old,id:clip.id}
        }else{
          const pool=(selected.length?selected:picks[lang.value]).filter(id=>id!==old.id)
          const other=pool.filter(id=>!parts.some(p=>p.id===id))
          const choices=other.length?other:pool
          if(!choices.length)throw new RangeError('noAlternative')
          const id=edit.voice||choices[Math.floor(Math.random()*choices.length)]
          const part=parts[i]={...old,id}
          const finale=i===parts.length-1&&await stadiumFinale([part],tw,playMode,signal)
          if(!finale&&tw&&!taiwan)taiwan=await loadTaiwan(signal,receiving)
          signal.throwIfAborted()
          next[i]=finale||await interruptible(performLine(tw?taiwan:engine,part,tw),signal)
        }
      }
      signal.throwIfAborted()
      stopSample()
      installMix(parts,next,sessionMood)
      try{await audio.play()}catch{showStatus(()=>tr('press'))}
    }catch(err){
      showStatus(()=>tr(signal.aborted?'prompt':err.message==='noAlternative'?'noAlternative':'failed'))
    }finally{
      job=null
      $('result').hidden=false
      state(false)
      updatePanel()
    }
  }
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
    button.onclick=()=>sample(button,'assets/audio/effects/'+file+'.wav',[],times,presets[0].cast.map(c=>c[0]),words)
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
      button.onclick=()=>sample(button,'assets/audio/roles/'+(tw?'tw/':'en/')+id+'.wav',[button],[0],[id],[quote])
      $('ranking').append(button)
    })
    $('examples').replaceChildren()
    for(const p of Object.values(radioDemos[lang.value])){
      const card=document.createElement('article')
      card.innerHTML='<button class="sample">'+icon+tr(p.name)+'</button><p>'+quote+'</p><div></div>'
      const buttons=p.ids.map(id=>{
        const b=document.createElement('button')
        b.append(portrait(id),names.get(id))
        b.onclick=()=>sample(b,'assets/audio/roles/'+(tw?'tw/':'en/')+id+'.wav',[b],[0],[id],[quote])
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
    resetPanel()
    audio.pause()
    clearReceiver()
    $('result').hidden=true
    updateGo()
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
          const hit=transitions[i]
          if(hit?.station&&t>=hit.inAt&&t<hit.outAt){
            ghost=hit.station
            frequency=station(ghost)
          }
        }
        break
      }
    }
    $('rxFace').style.setProperty('--scan',ghost?'url("../assets/images/icons/'+ghost+'.png")':'')
    receiver.classList.toggle('tuning',tuning)
    const state=player.paused?'PAUSE':tuning?'TUNING':'ON AIR'
    const channel='FM '+frequency.toFixed(1)+' · '+(tuning?'▂▃':'▂▃▅▇')
    if($('rxState').textContent!==state)$('rxState').textContent=state
    if($('rxChannel').textContent!==channel)$('rxChannel').textContent=channel
    if(!reduceMotion.matches)spectrum(player)
  }
  function syncReceiver(player){
    if(player!==sourcePlayer)return
    if(player===audio)stopAtCut()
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
  audio.onplay=()=>{updateGo();stopSample();document.body.classList.add('speaking');showReceiver(audio)}
  audio.onpause=()=>{updateGo();document.body.classList.remove('speaking');syncReceiver(audio)}
  audio.onseeked=()=>{updateGo();syncReceiver(audio)}
  audio.onended=()=>{
    updateGo()
    if(sourcePlayer===audio)clearReceiver()
    showStatus(()=>(previewing?tr(playMode)+' · ':'')+current.map(p=>names.get(p.id)).join(' → '))
  }
  example.onplay=()=>showReceiver(example)
  function refreshLanguage(){
    for(const id of names.keys())names.set(id,roleName(id))
    boxes.forEach(box=>box.parentNode.lastChild.data=names.get(box.value))
    updateRoles()
    count()
    updatePanel()
    updateGo()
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
  $('again').onclick=()=>{
    if(locked.size&&recordedKey===inputKey()){
      return remix(current.map((_,i)=>i).filter(i=>!locked.has(i)))
    }
    reroll=true
    try{line.form.requestSubmit()}finally{reroll=false}
  }
  $('share').onclick=async()=>{
    const src=audio.src
    try{
      const response=await fetch(src)
      if(!response.ok)throw new Error('audio unavailable')
      const file=new File([await response.blob()],'bumblebee-voice.wav',{type:'audio/wav'})
      if(src!==audio.src)return
      if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]})
      else{ $('save').click();showStatus(()=>tr('downloaded') )}
    }catch(e){if(e.name!=='AbortError'&&src===audio.src){audio.pause();clearReceiver();showStatus(()=>tr('share'))}}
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
