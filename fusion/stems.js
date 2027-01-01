// Resolve dry takes lazily for edits. Quick playback only needs the mixed WAV.
const readDemoStem=(()=>{
  let decoder
  async function load(file,signal){
    const response=await fetch('../assets/audio/demos/'+file,{signal,cache:'force-cache'})
    if(!response.ok)throw Error('Demo source '+response.status)
    const bytes=await response.arrayBuffer()
    decoder??=new OfflineAudioContext(1,1,44100)
    const buffer=await decoder.decodeAudioData(bytes)
    signal?.throwIfAborted()
    return buffer.getChannelData(0)
  }
  return async (lang,index,id,signal,files=new Map())=>{
    const tw=lang==='tw'
    const bank=tw?twPresets:presets
    const preset=bank.find(p=>p.cast[index][0]===id)
    // build-demos.cjs uses individual Mandarin recordings, including the new shout.
    const separate=tw&&preset===bank[1]
    const file=separate?'demo-src/'+id+'.wav':preset.sample
    if(!files.has(file))files.set(file,load(file,signal))
    const dry=await files.get(file)
    const cuts=preset.cuts
    const data=separate?dry:dry.slice(Math.round(cuts[index]*44100),Math.round(cuts[index+1]*44100))
    return {id,channel:id,wet:id==='orbit'?.91:1,tw,start:0,end:data.length/44100,
      file:{buffer:{getChannelData:()=>data}}}
  }
})()

async function demoStems(lang,mode,signal){
  const files=new Map()
  return Promise.all(radioDemos[lang][mode].ids.map((id,i)=>readDemoStem(lang,i,id,signal,files)))
}

async function alternateStem(lang,index,currentId,pool,signal){
  signal?.throwIfAborted()
  const bank=lang==='tw'?twPresets:presets
  const allowed=pool==null?null:new Set(pool)
  for(const preset of bank){
    const id=preset.cast[index]?.[0]
    if(id&&id!==currentId&&(!allowed||allowed.has(id)))return readDemoStem(lang,index,id,signal)
  }
  return null
}
