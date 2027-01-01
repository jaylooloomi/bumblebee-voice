// Bopomo VITS by evan1liu, CC BY-NC-SA 4.0. See README for attribution.
// sid, length scale, playback ratio, effect, wet amount, presence EQ (dB).
const twProfiles={
 tv:[0,1.22,1,'tv',.64,2],walkie:[1,1.03,.95,'walkie',.95,4],
 fm:[1,1.27,.89,'fm',1,-3],am:[1,1.35,.91,'am',.91,3],
 orbit:[0,1.08,1.09,'orbit',.94,2],stadium:[1,1.47,1.05,'stadium',.85,5],
 shop:[0,1.12,1.04,'fm',.88,5],weather:[2,1.21,1.09,'clean',0,3],
 night:[2,1.48,.93,'fm',.9,-6],nature:[0,1.56,.96,'clean',0,-2],
 trailer:[1,1.53,.81,'hall',.63,-1],ad:[1,1.13,1.14,'tv',.82,2],
 pilot:[2,1.02,1.06,'walkie',.83,4],chief:[1,1.14,.88,'stadium',.7,5],
 rescue:[1,.99,1.08,'phone',.85,3],tower:[0,1.37,.96,'phone',.96,1],
 cab:[1,1.14,.93,'tape',1,4],sub:[1,1.38,.85,'orbit',.91,-4],
 west:[1,1.58,.98,'tape',.95,1],boss:[1,1.31,.78,'fm',.98,2],
 sir:[2,1.45,1.08,'clean',0,-1],panic:[0,1.37,1.2,'tremolo',.83,4],
 hero:[1,1.17,1,'hall',.68,3],lab:[0,1.25,1.14,'chorus',1,4],
 toon:[2,1.27,1.32,'pixel',.29,3],rock:[1,1.18,1.04,'chorus',1,6],
 rap:[1,.92,.91,'fm',.96,3],market:[2,1.49,1,'tv',.93,-2],
 metro:[0,1.57,.98,'stadium',.72,2],auto:[2,1.34,.94,'robot',.63,1]
}
const twSource='https://huggingface.co/evan1liu/bopomo-taiwanese-vits-onnx/resolve/197e66a1a4b512e955850b99c17cc6f57a56527d/'
const twSymbols='_^$ ，。！？ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄪㄫㄬʔㄭㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦˉˊˇˋ˙'
function twPhones(line,dict){
  const text=line.normalize('NFKC').replace(/\d/g,n=>'零一二三四五六七八九'[n])
    .replace(/[\s，。！？、,.!?:;「」『』…—“”"（）()～~·-]/g,'')
  const phones=[]
  for(let i=0;i<text.length;){
    let word
    for(let n=Math.min(8,text.length-i);n;n--){
      const candidate=text.slice(i,i+n)
      if(Object.hasOwn(dict,candidate)){word=candidate;break}
    }
    if(!word)throw new RangeError('無法辨識「'+text[i]+'」，請使用繁體中文。')
    phones.push(...dict[word].split(' '))
    i+=word.length
  }
  return phones.map((phone,i)=>{
    const next=phones[i+1]
    if(next&&text[i]==='一'&&text[i-1]!=='第'&&!/[一二三四五六七八九零]/.test(text[i+1]))
      return next.endsWith('ˋ')?'ㄧˊ':'ㄧˋ'
    if(text[i]==='不'&&next?.endsWith('ˋ'))return 'ㄅㄨˊ'
    if(phone.endsWith('ˇ')&&next?.endsWith('ˇ'))return phone.slice(0,-1)+'ˊ'
    return /[ˊˇˋ˙]$/.test(phone)?phone:phone+'ˉ'
  }).join(' ')+(/[？?]$/.test(line)?'？':/[！!]$/.test(line)?'！':'。')
}
async function loadTaiwan(signal,progress){
  const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs')
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
  const dict=await (await fetch('../assets/dictionaries/zhuyin.json',{signal})).json()
  const response=await fetch(twSource+'bopomo-tw-vits.onnx',{signal,cache:'force-cache'})
  if(!response.ok)throw Error('model '+response.status)
  const total=Number(response.headers.get('content-length'))
  let bytes
  if(total&&response.body&&progress){
    const reader=response.body.getReader(),chunks=[]
    let loaded=0
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      chunks.push(value)
      loaded+=value.length
      progress({status:'progress',loaded,total})
    }
    bytes=await new Blob(chunks).arrayBuffer()
  }else bytes=await response.arrayBuffer()
  const session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']})
  const ints=(values,shape)=>new ort.Tensor('int64',BigInt64Array.from(values,BigInt),shape)
  return {async generate(line,{id,pace=1}){
    const [sid,length]=twProfiles[id]
    const ids=[1,0]
    for(const c of twPhones(line,dict)){
      const n=twSymbols.indexOf(c)
      if(n<0)throw new RangeError('不支援的注音 '+c)
      ids.push(n,0)
    }
    ids.push(2)
    const {output}=await session.run({
      input:ints(ids,[1,ids.length]),input_lengths:ints([ids.length],[1]),
      scales:new ort.Tensor('float32',Float32Array.of(.42,length/pace,.32),[3]),sid:ints([sid],[1])
    })
    return {audio:output.data,sampling_rate:22050}
  }}
}
