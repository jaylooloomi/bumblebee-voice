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
  const routes={
    encore:['am','orbit','stadium'],
    classic:['tv','walkie','fm','am','stadium','orbit'],
    action:['chief','pilot','rescue','walkie','sub'],
    soft:['night','nature','fm','sir','weather'],
    comic:['toon','shop','lab','ad','panic'],
    steel:['boss','orbit','trailer','auto','hero']
  }
  const names=new Map(stationsData.map(([id,name])=>[id,name]))
  const speaker=el('speaker'), status=el('voiceStatus'), player=el('voicePlayer')
  for(const [id,name] of names)speaker.add(new Option(name,id))
  speaker.add(new Option('隨機前 10 名','ranked'))
  speaker.value='ranked'
  if(names.has(initialVoice))speaker.value=initialVoice
  if(initialVoice==='city'||initialVoice==='tw-city'){
    speaker.value='tv'
    el('style').value='classic'
    el('scriptText').value=initialVoice==='city'?'I wish, to stay, with the boy.':'全員注意，鎖定目標，出發！'
  }
  const performanceStyle=el('style')
  if(initialVoice==='tw-encore'||initialVoice==='encore'){
    performanceStyle.value='encore'
    el('scriptText').value=initialVoice==='tw-encore'?'全員注意，鎖定目標，出發！':'I wish, to stay, with the boy.'
  }
  performanceStyle.onchange=()=>{
    speaker.disabled=performanceStyle.value==='encore'

  }
  performanceStyle.onchange()
  let engine,taiwan,job,result
  function plan(text,first,style,tw){
    let lines=text.split(tw?/(?<=[，。！？、；：,.!?;:])|\n+/:/(?<=[!?.,;:])\s+|\n+/).map(s=>s.trim()).filter(s=>clean(s))
    if(tw)lines=lines.flatMap(line=>line.match(/.{1,36}/gu)).filter(s=>clean(s))
    if(style!=='solo'&&lines.length===1){
      const tokens=tw?Array.from(new Intl.Segmenter('zh-TW',{granularity:'word'}).segment(lines[0]),s=>s.segment):lines[0].split(/\s+/)
      const size=Math.ceil(tokens.length/3)
      lines=[]
      while(tokens.length){
        const part=tokens.splice(0,size).join(tw?'':' ')
        if(clean(part))lines.push(part)
        else if(lines.length)lines[lines.length-1]+=part
      }
    }
    if(first==='ranked'&&style!=='encore'){
      const pool=voiceRanks[tw?'tw':'en'].slice(0,10)
      for(let i=pool.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[pool[i],pool[j]]=[pool[j],pool[i]]
      }
      const preferred=routes[style]||[]
      if(style!=='classic')pool.sort((a,b)=>Number(preferred.includes(b))-Number(preferred.includes(a)))
      return lines.map((line,i)=>({line,id:pool[style==='solo'?0:i%pool.length]}))
    }
    const cast=style==='encore'?routes.encore:[first,...(routes[style]||[]).filter(id=>id!==first)]
    return lines.map((line,i)=>({line,id:cast[i%cast.length]}))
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
  el('abortVoice').onclick=()=>{
    job?.abort()
    status.textContent='取消中，等待目前的下載或片段完成…'
  }
  el('generateVoice').onclick=async()=>{
    const text=el('scriptText').value.trim(), style=el('style').value, first=speaker.value
    const lang=el('voiceLang').value
    const tw=lang==='tw'||(lang==='auto'&&/\p{Script=Han}/u.test(text))
    if(tw){
      if(!clean(text)||text.length>240||/[a-z]/i.test(text)){
        status.textContent='請輸入繁體中文，英文請分開合成。'
        return
      }
    }else if(text.length>240||!/[a-z]/i.test(text)||/[^\x20-\x7e\s’‘“”–—…]/.test(text)){
      status.textContent='請輸入英文台詞，最多 240 字元。'
      return
    }
    const modern=['cinematic','chaos','vintage','core'].includes(style)
    let direction
    if(modern){
      const pool=voiceRanks[tw?'tw':'en'].slice(0,10)
      try{
        direction=directPerformance(text,tw,first==='ranked'?pool:[first,...pool.filter(id=>id!==first)],null,style)
        if(first!=='ranked'){
          const original=direction.parts[0].id
          for(const part of direction.parts)part.id=part.id===original?first:part.id===first?original:part.id
        }
      }catch(e){status.textContent='單次最多 12 段，請減少標點或分次合成。';return}
    }
    const parts=direction?.parts||plan(text,first,style,tw)
    if(parts.length>12){status.textContent='單次最多 12 段，請減少標點或分次合成。';return}
    job=new AbortController()
    const {signal}=job
    player.pause()
    el('voiceResult').hidden=true
    el('generateVoice').disabled=true
    el('abortVoice').disabled=false
    try{
      const finale=await stadiumFinale(parts,tw,style,signal)
      if(tw&&!taiwan&&(!finale||parts.length>1)){
        status.textContent='載入台灣華語模型與注音詞典…'
        taiwan=await loadTaiwan(signal)
      }else if(!tw&&!engine){
        status.textContent='正在載入朗讀引擎…'
        const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm')
        signal.throwIfAborted()
        engine=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
          dtype:'q8',device:'wasm',progress_callback:p=>{
            if(!signal.aborted&&p.status==='progress'&&p.total>1000000)
              status.textContent='下載語音模型 '+Math.round(p.progress)+'%'
          }
        })
      }
      const path=[]
      for(const [i,part] of parts.entries()){
        signal.throwIfAborted()
        status.textContent='合成 '+(i+1)+' / '+parts.length+'　'+names.get(part.id)
        path.push(finale&&part===parts.at(-1)?finale:await synth(tw?taiwan:engine,part,style==='steel'&&i%2===0))
      }
      signal.throwIfAborted()
      if(style!=='solo')alignRelay(path)
      const wav=modern?cinema(path,{mode:style,mood:direction.mood}).wav:render(path,style!=='solo')
      if(result)URL.revokeObjectURL(player.src)
      result={text,audio:new File([wav],first+'-'+style+'.wav',{type:'audio/wav'})}
      player.src=el('voiceSave').href=URL.createObjectURL(result.audio)
      el('voiceSave').download=result.audio.name
      el('voiceResult').hidden=false
      status.textContent=parts.map((p,i)=>names.get(p.id)+(style==='steel'&&i%2===0?'〔鋼芯〕':'')+'　'+p.line).join('\n')
    }catch(e){
      status.textContent=signal.aborted?'已取消。':e instanceof RangeError?e.message:'合成失敗。請檢查網路與可用記憶體，或縮短台詞後再試。'
      if(!signal.aborted)console.error(e)
    }finally{
      job=null
      el('abortVoice').disabled=true
      el('generateVoice').disabled=false
    }
  }
  async function saveVoice(lane){
    if(files.disabled||!result)return
    player.pause()
    const {audio,text}=result
    await libraryReady
    source.value='lyrics'
    source.onchange()
    if(!await importAudio([audio],text)){status.textContent='匯入失敗，仍可下載 WAV。';return}
    phrase.value=text
    el('route').value=''
    mode.value='clean'
    mode.onchange()
    mixFrom(file.items)
    if(lane!=null){
      el('lane').value=lane
      insertClips([{file,label:text,start:0,end:file.buffer.duration,channel:'clean'}],false)
      openTool('tracks')
    }else{
      openTool('effects')
      phrase.scrollIntoView({block:'center'})
    }
  }
  el('keepVoice').onclick=()=>saveVoice()
  for(const btn of document.querySelectorAll('[data-deck]'))btn.onclick=()=>saveVoice(btn.dataset.deck)
})()
