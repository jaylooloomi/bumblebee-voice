// Keep exports independent of the player's URL and playback position.
function downloadBeeFile(blob,name){
  const link=document.createElement('a')
  const url=URL.createObjectURL(blob)
  link.href=url
  link.download=name
  document.body.append(link)
  try{link.click()}finally{
    link.remove()
    // A download can consume the Blob asynchronously after the click.
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
}

function exportSrt(parts,boundaries,duration){
  if(!parts.length||parts.length!==boundaries.length)throw new RangeError('Invalid cue count')
  const cuts=[...boundaries,duration].map(t=>Math.round(t*1000))
  const pad=n=>String(n).padStart(2,'0')
  function stamp(ms){
    return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60]
      .map(pad).join(':')+','+String(ms%1000).padStart(3,'0')
  }
  const cues=parts.map(({line},i)=>{
    const start=cuts[i],end=cuts[i+1]
    if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start)throw new RangeError('Invalid cue')
    return [i+1,stamp(start)+' --> '+stamp(end),line.trim().replace(/[\r\n]+/g,' ')].join('\r\n')
  })
  downloadBeeFile(new Blob([cues.join('\r\n\r\n')+'\r\n\r\n'],{type:'application/x-subrip;charset=utf-8'}),'bumblebee-voice.srt')
}

async function exportClip(src,start,end,index){
  const response=await fetch(src,{cache:'force-cache'})
  if(!response.ok)throw Error('Audio unavailable')
  // Both bundled previews and generated mixes use cinema.js's canonical
  // 44-byte PCM header. Copy exact samples, including the original transitions.
  const wav=await response.blob()
  const header=new DataView(await wav.slice(0,44).arrayBuffer())
  const u16=at=>header.getUint16(at,true)
  const u32=at=>header.getUint32(at,true)
  const tag=at=>String.fromCharCode(...new Uint8Array(header.buffer,at,4))
  if(header.byteLength!==44||tag(0)!=='RIFF'||tag(8)!=='WAVE'||tag(12)!=='fmt '||
     u32(16)!==16||u16(20)!==1||u16(22)!==1||u32(24)!==44100||u16(32)!==2||u16(34)!==16||
     tag(36)!=='data'||u32(40)!==wav.size-44||wav.size%2)throw Error('Invalid mix WAV')
  const first=Math.round(start*44100)
  const last=Math.min(u32(40)/2,Math.round((end??Infinity)*44100))
  if(!Number.isFinite(first)||first<0||!(last>first))throw new RangeError('Invalid clip')
  const pcm=wav.slice(44+first*2,44+last*2)
  header.setUint32(4,36+pcm.size,true)
  header.setUint32(40,pcm.size,true)
  downloadBeeFile(new Blob([header,pcm],{type:'audio/wav'}),'bumblebee-voice-'+String(index+1).padStart(2,'0')+'.wav')
}
