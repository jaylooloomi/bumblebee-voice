// Shared by the realtime processor and WAV export. Input clips are mono 44.1 kHz.
function toneFilter(){
  let bass=0,mid=0
  return (x,h,m,l)=>{
    bass+=.035*(x-bass)
    mid+=.35*(x-mid)
    return bass*l+(mid-bass)*m+(x-mid)*h
  }
}
if(typeof AudioWorkletProcessor!=='undefined'){
  class Platter extends AudioWorkletProcessor{
    constructor(){
      super()
      this.p=0
      this.filter=toneFilter()
      this.controls=[1,1,1,1]
      this.tick=0
      this.port.onmessage=({data:d})=>{
        if(d.samples){
          this.samples=d.samples
          this.p=0
          this.running=this.touch=false
          this.filter=toneFilter()
        }
        if(d.controls)this.target=d.controls
        if(d.seek!=null)this.p=d.seek
        if(d.running!=null)this.running=d.running
        if(d.touch!=null){
          this.touch=d.touch
          this.goal=d.goal??this.p
        }
      }
    }
    process(inputs,outputs){
      const pcm=this.samples
      if(!pcm)return true
      const out=outputs[0][0],v=this.controls
      let power=0
      for(let j=0;j<out.length;j++){
        if(this.target)for(let i=0;i<4;i++)v[i]+=(this.target[i]-v[i])*.005
        // Follow the hand in both directions, stopping when the vinyl is held.
        const step=this.touch?Math.max(-5,Math.min(5,(this.goal-this.p)/200)):this.running?1:0
        const a=Math.floor(this.p),x=pcm[a]||0
        const sample=(x+((pcm[a+1]||0)-x)*(this.p-a))*Math.min(1,Math.abs(step)*10)
        out[j]=this.filter(sample,v[0],v[1],v[2])*v[3]
        power+=out[j]*out[j]
        this.p=Math.max(0,Math.min(pcm.length,this.p+step))
        if(this.p>=pcm.length&&!this.touch)this.running=false
      }
      if(++this.tick%6===0)this.port.postMessage({p:this.p,running:this.running,power:power/out.length})
      return true
    }
  }
  registerProcessor('bee-platter',Platter)
}

// One pass-through on the master bus. Transfer PCM off the audio thread in blocks.
if(typeof AudioWorkletProcessor!=='undefined'){
  class LiveTake extends AudioWorkletProcessor{
    constructor(){
      super()
      this.recording=false
      this.port.onmessage=({data})=>{
        if(data==='start'){
          this.block=new Int16Array(8192)
          this.used=0
          this.recording=true
          this.port.postMessage('started')
        }else if(data==='stop'){
          this.recording=false
          if(this.used)this.port.postMessage(this.block.slice(0,this.used))
          this.port.postMessage('ended')
        }
      }
    }
    process(inputs,outputs){
      const input=inputs[0][0],out=outputs[0][0]
      if(input)out.set(input)
      if(this.recording){
        for(let j=0;j<out.length;j++){
          this.block[this.used++]=Math.round(Math.max(-1,Math.min(1,out[j]))*32767)
          if(this.used===this.block.length){
            this.port.postMessage(this.block,[this.block.buffer])
            this.block=new Int16Array(8192)
            this.used=0
          }
        }
      }
      return true
    }
  }
  registerProcessor('bee-live-take',LiveTake)
}
