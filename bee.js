const clean = s => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,"")
const stamp = /\[(\d+):([0-5]\d(?:\.\d+)?)\]/g
const seconds = m => +m[1]*60 + +m[2]

function parse(text, file, duration) {
  const offset = Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0)/1000
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    const times = [...line.matchAll(stamp)].map(seconds)
    const body = line.replace(stamp,'').trim()
    for (const time of times) {
      let start = time, label = ''
      for (const part of body.split(/(<\d+:[0-5]\d(?:\.\d+)?>)/)) {
        if (!part.startsWith('<')) { label += part; continue }
        if (label.trim()) rows.push({start,label})
        start = seconds(part.match(/(\d+):([\d.]+)/)) + time-times[0]
        label = ''
      }
      rows.push({start,label})
    }
  }
  rows.sort((a,b)=>a.start-b.start)
  return rows.map(({start,label},i)=>({
    file,label,key:clean(label),start:Math.max(0,start-offset),
    end:Math.min(duration,rows[i+1] ? rows[i+1].start-offset : duration)
  })).filter(c=>c.key && c.end>c.start)
}

// Keep Latin word boundaries while allowing character-level CJK alignment.
function lookupKey(text){
  return text.normalize('NFKC').toLowerCase()
    .replace(/([\p{Script=Latin}\d])[^\p{L}\p{N}\p{M}]+(?=[\p{Script=Latin}\d])/gu,'$1 ')
    .replace(/[^\p{L}\p{N}\p{M} ]/gu,'').replace(/ +/g,' ').trim()
    .replace(/(?<=[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]) | (?=[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}])/gu,'')
}
function alternatives(sentence, clips, cadence=0){
  const s=lookupKey(sentence), index=new Map(), best=[]
  const latin=x=>!!x && /[\p{Script=Latin}\d]/u.test(x)
  for(const c of clips){
    const key=lookupKey(c.label ?? c.key)
    if(!key)continue
    if(!index.has(key[0]))index.set(key[0],[])
    index.get(key[0]).push({c,key})
  }
  best[s.length]=[{loss:0,cost:0,path:[]}]
  for(let i=s.length-1;i>=0;i--){
    if(s[i]===' '){best[i]=best[i+1];continue}
    const choices=best[i+1].map(t=>({loss:t.loss+1,cost:t.cost,path:[{missing:s[i],position:i},...t.path]}))
    for(const {c,key} of index.get(s[i])||[]){
      const j=i+key.length
      if(!s.startsWith(key,i))continue
      if(c.label && ((latin(s[i-1])&&latin(s[i]))||(latin(s[j-1])&&latin(s[j]))))continue
      for(const t of best[j]){
        const next=t.path[0]
        const joined=next && c.file && next.file===c.file && next.start===c.end
        const cost=t.cost+(joined ? .05 : 1)+(next && next.file!==c.file ? .2 : 0)+(1-(c.confidence??1))*.35
        choices.push({loss:t.loss,cost,path:[c,...t.path]})
      }
    }
    choices.sort((a,b)=>a.loss-b.loss||a.cost-b.cost)
    best[i]=choices.slice(0,3)
  }
  return best[0].filter(t=>t.loss===best[0][0].loss).map(t=>{
    const path=[]
    t.path.forEach((c,i)=>{
      const last=path.at(-1)
      if((!cadence||i%cadence) && c.file && last?.file===c.file && last.end===c.start){
        last.end=c.end
        last.label+=c.label
        last.key+=c.key
      }else path.push({...c})
    })
    return path
  })
}
function search(...args){return alternatives(...args)[0]}
// Each sweep overlaps both voices by 105 ms. Keep the centre clear of syllables.
function tuneGap(i){return [.205,.285][i%2]}
const tuneWing=.105
function tuneSound(i,rate){
  const n=Math.round((tuneGap(i)+2*tuneWing)*rate)
  const out=new Float32Array(n)
  const high=filterSection(rate,330,true),low=filterSection(rate,5900)
  let seed=987+i,phase=0,body=0
  for(let j=0;j<n;j++){
    const u=j/n,t=j/rate
    const turn=u*u*(3-2*u)+.042*Math.sin(22*u)*Math.sin(Math.PI*u)
    const z=i%2?1-turn:turn
    const detune=Math.abs(z-.71)
    phase+=2*Math.PI*(260+2900*detune+32*Math.sin(96*t))/rate
    const hiss=low(high(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1))
    body+=(hiss-body)*(.06+.42*z)
    const flutter=.78+.22*Math.cos(119*t+2*Math.sin(44*t))
    const contact=Math.exp(-(((u-.23)/.012)**2))+Math.exp(-(((u-.79)/.016)**2))
    const lock=1-.74*Math.exp(-((detune/.061)**2))
    const radio=(.095*hiss+.18*body)*flutter*lock+.042*Math.sin(phase)*(.6+.4*flutter)
    out[j]=Math.sin(Math.PI*u)**1.35*(radio+contact*.25*hiss)
  }
  return out
}

function render(path,radio,mode="clean",mix=1,rate=44100,normalize=true){
  const gaps=path.slice(1).map((_,i)=>radio?Math.round(rate*tuneGap(i)):0)
  const parts = path.map(c=>c.file.buffer.getChannelData(0).subarray(Math.round(c.start*rate),Math.round(c.end*rate)))
  const tail = mix ? Math.ceil(rate*({steel:.13,stadium:.31,orbit:.09,hall:.36,tape:.005,chorus:.024,phone:.01,walkie:.01}[path.at(-1).channel||mode]||0)) : 0
  let seed=314159
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let effect, current
  const n = tail + parts.reduce((sum,p)=>sum+p.length,0)+gaps.reduce((a,b)=>a+b,0)
  const v = new DataView(new ArrayBuffer(44+n*2))
  const tag = (at,s)=>[...s].forEach((ch,i)=>v.setUint8(at+i,ch.charCodeAt()))
  const int = (at,x)=>v.setUint32(at,x,true)
  tag(0,'RIFF'); int(4,36+n*2); tag(8,'WAVEfmt '); int(16,16)
  int(20,65537); int(24,rate); int(28,rate*2); int(32,16*65536+2)
  tag(36,'data'); int(40,n*2)
  let pos=44
  function write(x){v.setInt16(pos,Math.round(Math.max(-1,Math.min(1,effect(x)))*32767),true);pos+=2}
  parts.forEach((p,k)=>{
    const channel=path[k].channel||mode
    const tw=path[k].tw||/\p{Script=Han}/u.test(path[k].label||'')
    const arena=tw&&channel==='stadium'
    if(channel!==current||tw||path[k-1]?.tw){
      current=channel
      const wet=path[k].wet??mix
      effect=processor(channel,wet,rate,noise)
      if(arena&&wet){
        // Parallel dry attack and short PA reflections keep consonants up front.
        const space=effect, body=filterSection(rate,245), edge=filterSection(rate,1650,true)
        // Offset the backing voice and lower it by about two semitones.
        const backing=new Float32Array(Math.ceil(rate*.13))
        let frame=0
        const tap=phase=>backing[(frame+backing.length-Math.round(rate*(.039+.075*phase)))%backing.length]
        effect=x=>{
          backing[frame%backing.length]=x
          const phase=frame*1.5/rate%1
          const blend=.5-.5*Math.cos(2*Math.PI*phase)
          const crowd=tap(phase)*blend+tap((phase+.5)%1)*(1-blend)
          frame++
          const drive=Math.tanh(2.1*(x+.48*body(x)+.24*edge(x)))
          return .48*space(drive)+.34*(x+wet*(drive-x))+.18*wet*Math.tanh(3*crowd)
        }
      }
    }
    if(k) pos+=2*gaps[k-1]
    let peak=normalize ? .225 : .9
    for(const x of p) peak=Math.max(peak,Math.abs(x))
    const relay=tw&&radio&&parts.length>1
    for(let j=0;j<p.length;j++){
      const t=j/p.length
      const level=arena?(.72+.42*t):relay?(k===0?.74:k===1?.86:1):1
      write(p[j]*level*.9/peak*Math.min(1,j/441,(p.length-1-j)/441))
    }
  })
  for(let i=0;i<tail;i++) write(0)
  let edge=0
  if(radio)gaps.forEach((gap,i)=>{
    edge+=parts[i].length
    const fx=tuneSound(i,rate),start=edge-Math.round(rate*tuneWing)
    for(let j=0;j<fx.length;j++){
      if(start+j<0||start+j>=n)continue
      const at=44+2*(start+j)
      const x=v.getInt16(at,true)/32768
      v.setInt16(at,32767*Math.max(-1,Math.min(1,x*(1-.28*Math.sin(Math.PI*j/fx.length)**2)+fx[j])),true)
    }
    edge+=gap
  })
  return v.buffer
}

// Anchor the original encore sweeps to speech, not to the TTS model's padding.
function alignRelay(path){
  if(path.length<2)return
  for(const c of path){
    const data=c.file.buffer.getChannelData(0)
    let peak=0
    for(const x of data)peak=Math.max(peak,Math.abs(x))
    const threshold=Math.max(.001,peak*.009)
    const first=data.findIndex(x=>Math.abs(x)>threshold)
    if(first<0)continue
    let last=data.length-1
    while(last>first&&Math.abs(data[last])<=threshold)last--
    c.start=Math.max(0,first-882)/44100
    c.end=Math.min(data.length,last+1103)/44100
  }
}
