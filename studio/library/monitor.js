import '../../engine/radio/modes.js'
class Monitor extends AudioWorkletProcessor {
  constructor(){
    super()
    this.fx=x=>x
    this.port.onmessage=({data})=>this.fx=globalThis.makeEffect(...data,sampleRate)
  }
  process([input],[output]){
    if(input[0]) output[0].forEach((_,i)=>output[0][i]=this.fx(input[0][i])*.45)
    return true
  }
}
registerProcessor('monitor',Monitor)
