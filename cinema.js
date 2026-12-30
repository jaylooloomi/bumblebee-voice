// Offline mono bus. All cue times come from the same integer sample clock as the WAV.
function cinema(path,{mode='cinematic',mood='neutral',seed,ghost}={}){
  if(!path.length)throw new RangeError('Empty programme')
  const rate=44100, tau=2*Math.PI, frames=t=>Math.round(t*rate)
  let state=(seed??Math.random()*4294967296)>>>0
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const clamp=x=>Math.max(0,Math.min(x,1))
  const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x))
  const core=mode==='core', chaos=mode==='chaos', vintage=mode==='vintage'
  const tender=mood==='tender', force=['military','urgent','heroic'].includes(mood)
  const last=path.length-1
  // Draw the entire cue sheet first, so different source lengths never change the edit.
  const choices=['jump','sweep','search','glide','drop']
  const ranges=[[.04,.09],[.18,.32],[.32,.55],[.1,.22],[.06,.15]]
  const odds=chaos?[.38,.49,.75,.85,1]:vintage?[.09,.59,.89,.94,1]:
    tender?[.05,.53,.63,.98,1]:mood==='urgent'?[.52,.72,.77,.87,1]:
    mood==='comedy'?[.18,.32,.64,.85,1]:[.25,.6,.75,.9,1]
  const gaps=path.slice(1).map((_,i)=>{
    const roll=(rand()+.08)%1
    const index=core?(i===last-1?3:2):odds.findIndex(x=>roll<x)
    const [min,max]=ranges[index]
    const length=frames(min+(max-min)*rand()**(chaos?2:1))
    return {kind:choices[index],length}
  })
  const boundaries=[], transitions=[]
  let size=0
  const clips=path.map((p,i)=>{
    const raw=p.file.buffer.getChannelData(0).subarray(frames(p.start),frames(p.end))
    // Preserve role filters, including Mandarin PA support and room tails.
    const pcm=new Int16Array(render([p],false),44)
    const at=size
    boundaries.push(at/rate)
    size+=raw.length+(i===last?0:frames(p.gap??0))+(gaps[i]?.length||0)
    if(i===last)size+=Math.max(pcm.length-raw.length,frames(core?.16:.045))
    return {at,pcm,raw}
  })
  const mix=new Float32Array(size)
  clips.forEach(({at,pcm,raw},i)=>{
    const final=i===last, bold=force&&final
    const steel=core?processor('steel',1,rate,rand):null
    const body=filterSection(rate,230)
    const edge=filterSection(rate,1650,true)
    let energy=0,peak=.12
    for(const x of raw)peak=Math.max(peak,Math.abs(x))
    for(const x of pcm)energy+=(x/32768)**2
    // Moderate level matching without erasing differences between stations.
    const gain=Math.min(1.9,Math.max(.68,.174/Math.sqrt(energy/pcm.length||1)))
    const n=Math.min(size-at,Math.max(pcm.length,raw.length+(core?frames(.16):0)))
    for(let j=0;j<n;j++){
      const t=j/raw.length
      let x=(pcm[j]||0)/32768*gain
      if(core){
        const lock=ease((i+clamp(t))/(last+1)*1.42)
        const dry=(raw[j]||0)/peak*Math.min(1,j/220,Math.max(0,(raw.length-j)/300))
        const machine=steel(dry)
        x=x*(1-.94*lock)+machine*lock*1.2
      }
      if(bold)x=(x+.36*body(x)+.17*edge(x))*(1.15+.22*clamp(t))
      if(tender)x*=.92
      if(chaos&&i>0&&t<.15)x*=.72+.28*Math.cos(j*tau*25/rate)
      mix[at+j]+=x*(path[i].gain??1)*Math.min(1,(n-j)/440)
    }
  })

  gaps.forEach(({kind,length},i)=>{
    const prev=clips[i], next=clips[i+1]
    const wing=Math.min(frames(kind==='jump'?.028:kind==='drop'?.045:.094),
      prev.raw.length>>2,next.raw.length>>2)
    const start=next.at-length-wing, n=length+2*wing
    transitions.push({kind,start:start/rate,end:(start+n)/rate})
    const search=kind==='search', slide=kind==='glide', drop=kind==='drop'
    const high=filterSection(rate,395,true),low=filterSection(rate,vintage?3450:6200)
    const band=filterSection(rate,1400,false,2.1)
    const other=ghost?.length?ghost:clips[(i+2)%clips.length].raw
    const span=Math.min(other.length,frames(.04+.08*rand()),length)
    let from=0,best=0
    // Find a voiced sliver instead of sampling silence at the edge of a file.
    for(let k=0;k<8;k++){
      const offset=Math.floor(rand()*(other.length-span))
      let power=0
      for(let j=0;j<span;j+=16)power+=other[offset+j]**2
      if(power>best){best=power;from=offset}
    }
    const reverse=rand()<.5, pitch=760+rand()*900
    let phase=0,smoothed=0
    for(let j=0;j<n;j++){
      const u=j/n, sec=j/rate
      const dial=ease(u)+(search?.115:.035)*Math.sin(21*u)*Math.sin(Math.PI*u)
      const detune=Math.abs((reverse?1-dial:dial)-.67)
      const hz=slide?140+pitch*(1-ease(u))**2:210+pitch*2*detune
      phase+=tau*hz/rate
      const hiss=low(high(rand()*2-1))
      smoothed+=(hiss-smoothed)*(.05+.48*clamp(dial))
      const lock=1-.85*Math.exp(-((detune/.06)**2))
      const contact=Math.exp(-(((u-.21)/.014)**2))+Math.exp(-(((u-.8)/.011)**2))
      const env=Math.sin(Math.PI*u)**1.25
      const texture=(.135*hiss+.21*smoothed)*(.78+.22*Math.cos(sec*120))*lock
      let fx=texture+.052*Math.sin(phase)
      if(search||chaos){
        const p=j-Math.floor((n-span)*.47)
        if(p>=0&&p<span)fx+=.40*band(Math.tanh(4*other[from+p]))*Math.sin(Math.PI*p/span)
      }
      if(slide)fx=texture*.36+.080*Math.sin(phase)+.024*Math.sin(2.02*phase)
      if(drop)fx*=u<.28||u>.75?1:0
      if(kind==='jump')fx=texture*.76
      const signal=env*(fx+.44*contact*hiss)*(tender?.58:chaos?1.2:1)
      mix[start+j]=mix[start+j]*(1-(drop?.86:.27)*env)+signal
    }
  })

  // All stations feed the same small speaker, metal shell and soft limiter.
  const high=filterSection(rate,vintage?475:80,true)
  const cone=filterSection(rate,vintage?2320:8500)
  const shell=filterSection(rate,780,false,1.9)
  const out=new Float32Array(size)
  for(let j=0;j<size;j++){
    const t=j/rate
    let x=mix[j]
    if(vintage){
      const pos=Math.max(0,j-86-59*Math.sin(tau*1.65*t)-6*Math.sin(tau*9*t))
      const a=Math.floor(pos)
      x=mix[a]+(mix[a+1]-mix[a])*(pos-a)+.05*(rand()-.5)
    }
    const box=cone(high(x))
    const reflection=.085*(out[j-311]||0)+.052*(out[j-487]||0)
    const y=.86*box+.105*shell(box)+reflection+(vintage?0:.13*x)
    out[j]=.96*Math.tanh(y*(vintage?2.3:1.43))*Math.min(1,j/110,(size-j)/441)
  }
  const wave=new DataView(new ArrayBuffer(44+2*size))
  const tag=(at,s)=>[...s].forEach((c,i)=>wave.setUint8(at+i,c.charCodeAt(0)))
  const int=(at,x)=>wave.setUint32(at,x,true)
  tag(0,'RIFF');int(4,36+size*2);tag(8,'WAVEfmt ');int(16,16)
  int(20,65537);int(24,rate);int(28,rate*2);int(32,16*65536+2)
  tag(36,'data');int(40,size*2)
  for(let j=0;j<size;j++)wave.setInt16(44+j*2,Math.round(out[j]*32767),true)
  return {wav:wave.buffer,boundaries,transitions}
}
