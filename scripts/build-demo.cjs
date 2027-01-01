// Use the studio DSP and speaker-specific cuts.
const assets=require('./assets.cjs')
const vm=require('node:vm')
const ctx=vm.createContext({})
for(const name of ['modes.js','bee.js','stations.js'])vm.runInContext(assets.read(name,'utf8'),ctx)
function readVoice(channel){
  const input=require('node:fs').readFileSync(require('node:path').join(__dirname,'inputs','voice-'+channel+'.wav'))
  const first=input.indexOf('data')+8
  if(first<8||input.readUInt32LE(24)!==44100||input.readUInt16LE(22)!==1||input.readUInt16LE(34)!==16)
    throw Error('Expected mono 44.1 kHz 16-bit WAV')
  return new Int16Array(input.buffer,input.byteOffset+first,input.readUInt32LE(first-4)/2)
}
function asFile(pcm){
  // Match Chromium PCM decoding, including float32 scaling before multiplication.
  const samples=Float32Array.from(pcm,s=>s*Math.fround(1/(s<0?32768:32767)))
  return {buffer:{getChannelData:()=>samples}}
}
for(const {cast,cuts,preview,sample} of vm.runInContext('presets',ctx)){
  const raw=new Int16Array(Math.round(cuts[3]*44100))
  cast.forEach(([channel,,,marks],i)=>{
    const pcm=readVoice(channel)
    const solo=ctx.render([{file:asFile(pcm),start:0,end:pcm.length/44100}],false,channel,1)
    assets.write(channel+'.wav',Buffer.from(solo))
    raw.set(pcm.subarray(Math.round(marks[i]*44100),Math.round(marks[i+1]*44100)),Math.round(cuts[i]*44100))
  })
  const file=asFile(raw)
  const header=Buffer.from(ctx.render([{file,start:0,end:cuts[3]}],false)).subarray(0,44)
  assets.write(sample,Buffer.concat([header,Buffer.from(raw.buffer)]))
  const path=cast.map(([channel],i)=>({channel,file,start:cuts[i],end:cuts[i+1]}))
  assets.write(preview,Buffer.from(ctx.render(path,true,'clean',1)))
}
// Use the DJ take again so listeners can compare the same voice across effects.
const voice=readVoice('fm')
assets.write('steel.wav',Buffer.from(ctx.render([
  {file:asFile(voice),start:0,end:voice.length/44100}
],false,'steel',1)))
for(const {sample,cast,cuts,preview} of vm.runInContext('twPresets',ctx)){
  const input=assets.read(sample)
  const pcm=new Int16Array(input.buffer,input.byteOffset+input.indexOf('data')+8,cuts[3]*44100)
  const file=asFile(pcm)
  const path=cast.map(([channel],i)=>({channel,file,start:cuts[i],end:cuts[i+1],tw:true}))
  assets.write(preview,Buffer.from(ctx.render(path,true)))
  if(assets.url(preview)===assets.url('tw-demo.wav'))
    assets.write('tw-steel.wav',Buffer.from(ctx.render([{file,start:0,end:cuts[3]}],false,'steel')))
}
