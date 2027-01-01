const assert=require('node:assert/strict')
require('node:vm').runInThisContext(require('../../scripts/assets.cjs').read('projection.js','utf8'))
const x=Float32Array.from({length:44100},(_,i)=>.5*Math.sin(2*Math.PI*190*i/44100))
const original=x.slice()
for(const tw of [true,false]){
  assert.equal(projectVoice(x,tw,{kind:'neutral',strength:1}),x)
  for(const kind of ['warning','cheer','command']){
    assert.equal(projectVoice(x,tw,{kind,strength:0}),x)
    const project=data=>projectVoice(data,tw,{kind,strength:1})
    const y=project(x)
    assert.equal(y.length,x.length)
    assert(y.every(v=>Math.abs(v)<=.961))
    const pitch=y.filter((v,i)=>v>=0&&y[i-1]<0).length
    assert(pitch>195&&pitch<245,kind+' '+pitch)
    for(const n of [0,1,700,881,882,1764,2647,2700,3000,4011,44100]){
      const tail=new Float32Array(n)
      assert.equal(project(tail),tail)
      if(!n)continue
      tail[n-1]=.7
      const output=project(tail)
      assert(output.every(Number.isFinite))
      assert(output.at(-1)>.1)
    }
  }
}
assert.deepEqual(x,original)
console.log('PASS projection')
