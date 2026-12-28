// Run with Node from the repo root. Use the same DSP as the studio.
const fs=require('node:fs')
const vm=require('node:vm')
const context=vm.createContext({})
for(const name of ['modes.js','bee.js'])vm.runInContext(fs.readFileSync(name,'utf8'),context)
const input=fs.readFileSync('sample.wav')
const first=input.indexOf('data')+8
const samples=Float32Array.from(new Int16Array(input.buffer,input.byteOffset+first,(input.length-first)/2),s=>s/32768)
const file={buffer:{getChannelData:()=>samples}}
const channels=['tv','walkie','fm']
const points=[0,1.18,2.34,3.65]
const path=channels.map((channel,i)=>({channel,file,start:points[i],end:points[i+1]}))
fs.writeFileSync('demo.wav',Buffer.from(context.render(path,true,'clean',1)))
for(const channel of channels){
  const pcm=context.render([{file,start:0,end:3.65}],false,channel,1)
  fs.writeFileSync(channel+'.wav',Buffer.from(pcm))
}
