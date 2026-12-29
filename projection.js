// Mono 44.1 kHz. Shift short overlapping grains, phase-aligning each new
// grain to the preceding one. The analysis clock stays on the original
// timeline, so lifting the pitch never cuts off the last syllable.
function projectVoice(samples,tw,{kind,strength}={}){
  const amount=Math.min(1,Number(strength)||0)
  if(!(amount>0)||!['warning','cheer','command'].includes(kind))return samples
  const n=samples.length
  let peak=0
  for(const x of samples)peak=Math.max(peak,Math.abs(x))
  if(peak<1e-5)return samples
  let start=0,end=n-1
  while(Math.abs(samples[start])<peak*.04)start++
  while(Math.abs(samples[end])<peak*.04)end--
  const out=samples.slice()
  const cheer=kind==='cheer', warning=kind==='warning'
  const hop=882
  // A broad contour respects the local pitch movement of Mandarin tones.
  const position=i=>Math.max(0,Math.min(1,(i-start)/Math.max(1,end-start)))
  const emphasis=t=>cheer?.32+.68*Math.sin(Math.PI*t*.71):
    warning?.48+.52*Math.sin(Math.PI*(.25+.74*t)): .35+.65*Math.sin(Math.PI*t)
  const weight=j=>.5-.5*Math.cos(Math.PI*j/hop)
  for(let i=hop;i+2*hop<n;i+=hop){
    const t=position(i+hop)
    const semitones=(.65+(cheer?2.45:warning?1.98:1.42)*emphasis(t))*(tw?.82:1)
    let step=2**(semitones*amount/12)
    const span=Math.ceil((2*hop-1)*step)+1
    const origin=i-Math.round(hop*(step-1))
    let offset=origin,best=-Infinity
    // Search one pitch period either side. Bias weak/fricative matches
    // toward their original time so consonant transients stay intelligible.
    const limit=Math.min(n-span-1,origin+344)
    for(let k=Math.max(0,origin-344);k<=limit;k+=4){
      let xy=0,xx=0,yy=0
      for(let j=64;j<hop-64;j+=8){
        const a=out[i+j],b=samples[k+Math.round(j*step)]
        xy+=a*b
        xx+=a*a
        yy+=b*b
      }
      const score=2*xy/(xx+yy+1e-8)-.13*Math.abs(k-origin)/344
      if(score>best){best=score;offset=k}
    }
    if(best<.22){step=1;offset=i}
    for(let j=0;j<2*hop;j++){
      const p=offset+j*step,k=Math.floor(p)
      const x=samples[k]+(p-k)*(samples[k+1]-samples[k])
      if(j<hop)out[i+j]+=weight(j)*(x-out[i+j])
      else out[i+j]=x
    }
  }
  // Return to the dry timeline at the very end without an abrupt splice.
  const tail=Math.floor((n-1)/hop)*hop
  for(let i=Math.max(0,tail-hop);i<tail;i++){
    out[i]+=weight(i-tail+hop)*(samples[i]-out[i])
  }
  // Parallel soft saturation emphasizes vowel harmonics; retain the dry
  // attack and add a quiet, slightly detuned early reflection on cheers.
  let body=0,edge=0,maximum=0
  const dry=out.slice()
  for(let i=0;i<n;i++){
    const x=dry[i]/peak,t=position(i)
    body+=.17*(x-body)
    edge+=.50*(x-edge)
    const force=amount*emphasis(t)
    const harmonic=Math.tanh(3.1*body)-body
    const p=i-760-18*Math.sin(i*.00057),a=Math.floor(p)
    const backing=a<0?0:(dry[a]+(p-a)*(dry[a+1]-dry[a]))/peak
    const y=x+force*(.59*harmonic+.61*(edge-body)+(cheer?.135:.051)*backing)
    out[i]=y*(1+.28*force)
    maximum=Math.max(maximum,Math.abs(out[i]))
  }
  const gain=Math.min(.96,peak*(1+.32*amount))/Math.max(1e-8,maximum)
  for(let i=0;i<n;i++)out[i]*=gain
  return out
}
