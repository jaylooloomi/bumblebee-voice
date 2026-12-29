const performLine=(()=>{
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
  return async function(model,{line,id,speed:pace=1,intent},tw,steel=false){
    // Project the original speaker; do not replace words or Taiwanese phonemes.
    const delivery=intent||shoutIntent(line,tw)
    const {kind,strength}=delivery
    if(strength){
      const change=kind==='cheer'?-.18:kind==='warning'?.035:-.035
      pace=Math.min(1.16,Math.max(.82,pace+strength*change))
    }
    const [voice,speed,pitch,channel,wet,gain]=tw?twProfiles[id]:voices[id]
    let utterance=strength>=.75&&!/[.!?。！？]$/.test(line)?line+(tw?'！':'!'):line
    // Kokoro spells out uppercase IT, GO and similar short words as initials.
    if(!tw&&strength&&!/[a-z]/.test(line))utterance=utterance.toLowerCase()
    const raw=await model.generate(utterance,{voice,speed:speed*pace,id,pace})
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
    // Start the cheer on the voice, not the model's leading silence.
    // Use the small rate lift only on cheers and leave room for the full release.
    if(kind==='cheer'&&strength>0){
      const first=raw.audio.findIndex(x=>Math.abs(x)>.025)
      let last=raw.audio.length-1
      while(last>first&&Math.abs(raw.audio[last])<.025)last--
      if(first>=0&&last>first){
        const scale=raw.sampling_rate*pitch
        const lift=(tw?.13:.17)*strength
        const curve=[0,.18,.56,1,.96,.63,.21,0].map(v=>pitch*(1+lift*v))
        node.playbackRate.setValueCurveAtTime(curve,first/scale,(last-first)/scale)
      }
    }
    node.start()
    const buffer=await ctx.startRendering()
    if(strength)buffer.copyToChannel(projectVoice(buffer.getChannelData(0),tw,delivery),0)
    return {id,tw,file:{buffer},start:0,end:buffer.duration,channel:steel?'steel':channel,wet:steel?1:wet}
  }
})()
