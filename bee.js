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

// Minimize missing characters first, then the number of cuts.
function search(sentence, clips, cadence=0) {
  const s = clean(sentence), best = []
  best[s.length] = {loss:0,path:[]}
  for(let i=s.length-1;i>=0;i--){
    const next = best[i+1]
    best[i] = {loss:next.loss+1,path:[{missing:s[i]},...next.path]}
    for(const c of clips){
      if(!s.startsWith(c.key,i)) continue
      const tail = best[i+c.key.length]
      if(tail.loss<best[i].loss || (tail.loss===best[i].loss && tail.path.length+1<best[i].path.length))
        best[i] = {loss:tail.loss,path:[c,...tail.path]}
    }
  }
  const merged=[]
  let count=0
  for(const c of best[0].path){
    const last=merged.at(-1)
    if((!cadence || count%cadence) && c.file && last?.file===c.file && last.end===c.start){
      last.end=c.end
      last.label+=c.label
      last.key+=c.key
    }else merged.push({...c})
    count++
  }
  return merged
}

function render(path,radio,mode="clean",mix=1,rate=44100){
  const gap = radio ? Math.round(rate*.09) : 0
  const parts = path.map(c=>c.file.buffer.getChannelData(0).subarray(Math.round(c.start*rate),Math.round(c.end*rate)))
  const tail = mix ? Math.ceil(rate*({hall:.36,tape:.005,chorus:.024,phone:.01,walkie:.01}[mode]||0)) : 0
  const effect = processor(mode,mix,rate)
  const n = tail + parts.reduce((sum,p)=>sum+p.length,0)+gap*(parts.length-1)
  const v = new DataView(new ArrayBuffer(44+n*2))
  const tag = (at,s)=>[...s].forEach((ch,i)=>v.setUint8(at+i,ch.charCodeAt()))
  const int = (at,x)=>v.setUint32(at,x,true)
  tag(0,'RIFF'); int(4,36+n*2); tag(8,'WAVEfmt '); int(16,16)
  int(20,65537); int(24,rate); int(28,rate*2); int(32,16*65536+2)
  tag(36,'data'); int(40,n*2)
  let pos=44
  function write(x){v.setInt16(pos,Math.round(Math.max(-1,Math.min(1,effect(x)))*32767),true);pos+=2}
  parts.forEach((p,k)=>{
    if(k) for(let j=0;j<gap;j++) write(((Math.random()-.5)*.23+(mode==="tv"?.14*Math.sin(2*Math.PI*940*j/rate):0))*Math.sin(Math.PI*j/gap))
    let peak=.225
    for(const x of p) peak=Math.max(peak,Math.abs(x))
    for(let j=0;j<p.length;j++)
      write(p[j]*.9/peak*Math.min(1,j/441,(p.length-1-j)/441))
  })
  for(let i=0;i<tail;i++) write(0)
  return v.buffer
}
