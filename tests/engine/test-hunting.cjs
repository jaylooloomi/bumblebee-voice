// Exercise the same synchronous bus used by the studio and offline demo builder.
const assets=require('../../scripts/assets.cjs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['stations.js','modes.js','bee.js','airwaves.js','cinema.js','fusion/demos.js'])
  vm.runInThisContext(assets.read(file,'utf8'))
for(const lang of ['en','tw']){
  const stations=new Set()
  for(const demo of Object.values(radioDemos[lang])){
    const hits=demo.transitions.filter(x=>x.station)
    assert.equal(hits.length,1)
    stations.add(hits[0].station)
    const wav=assets.read(demo.preview.split('?')[0])
    const hit=hits[0]
    const pcm=new Int16Array(wav.buffer,wav.byteOffset+44)
    const part=pcm.slice(Math.round(hit.inAt*44100),Math.round(hit.outAt*44100))
    assert.ok(part.some(x=>Math.abs(x)>1000))
  }
  assert.equal(stations.size,4)
}
const raw=Float32Array.from({length:4410},(_,i)=>.2*Math.sin(i*.08))
const path=['weather','shop','metro','fm','walkie','weather'].map(id=>({
  id,channel:'clean',wet:0,start:0,end:.1,file:{buffer:{getChannelData:()=>raw}}
}))
assert.equal(cinema(path.slice(0,1)).transitions.length,0)
const seen=new Set()
for(let seed=1;seed<=32;seed++){
  const opts={seed,mode:['cinematic','vintage','core','chaos'][seed%4]}
  const mix=cinema(path,opts)
  assert.deepEqual(mix.transitions,cinema(path,opts).transitions)
  let last=-2
  mix.transitions.forEach(({station,inAt,outAt},i)=>{
    if(!station)return
    seen.add(station)
    assert.ok(i-last>1)
    last=i
    assert.ok(station!==path[i].id&&station!==path[i+1].id)
    assert.ok(inAt>=mix.boundaries[i]&&outAt<=mix.boundaries[i+1]-.074)
    assert.ok(outAt-inAt>=.15&&outAt-inAt<=.401)
  })
  assert.ok(last>=0)
}
assert.equal(seen.size,5)
console.log('PASS radio hunting: 8 previews, 32 seeded mixes, single voice')
