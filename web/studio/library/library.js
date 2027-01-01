// Keep one record per decoded asset. Metadata revisions reuse the same content ID.
const catalog=new Map(), picker=el('assets')
let db, revision=0
function persist(asset,remove=false){
  const ticket=++revision
  const report=msg=>{if(ticket===revision)el('stored').textContent=msg}
  report('儲存中…')
  const fail=()=>report('儲存失敗，變更僅留在記憶體，請檢查瀏覽器空間。')
  try{
    const tx=db.transaction('audio','readwrite')
    tx.oncomplete=()=>report('已儲存在此瀏覽器')
    tx.onabort=fail
    const store=tx.objectStore('audio')
    if(remove)store.delete(asset.id)
    else store.put({id:asset.id,name:asset.name,samples:asset.buffer.getChannelData(0),
      items:asset.items.map(({file,...metadata})=>metadata)})
  }catch{fail()}
}
function refresh(){
  clips=[...catalog.values()].sort((a,b)=>a.id.localeCompare(b.id)).flatMap(a=>a.items)
  picker.replaceChildren(...Array.from(catalog.values(),(a,i)=>new Option(
    (i+1)+' · '+a.name+' · '+a.items.length+' 段',a.id)))
  if(file)picker.value=file.id
  el('remove').disabled=!file
  mix.disabled=direct()?!file:!clips.length&&!clean(phrase.value)
  el('library').textContent=catalog.size+' 個素材 · '+clips.length+' 段'
  el('route').hidden=el('cadence').hidden=direct()
  reset()
}
function activate(asset){
  clearStudio()
  if(asset){
    bank=asset.items
    openStudio(asset)
    bank.forEach(token)
  }
  refresh()
}
picker.onchange=()=>activate(catalog.get(picker.value))
el('remove').onclick=()=>{
  if(!file||!confirm('從本機素材庫移除 '+file.name+' 和相關標記？'))return
  persist(file,true)
  catalog.delete(file.id)
  activate(catalog.values().next().value)
}
async function restore(){
  files.disabled=source.disabled=el('rec').disabled=true
  try{
    db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('voice-fm-bee',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('audio',{keyPath:'id'})
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
    })
    const rows=await new Promise((resolve,reject)=>{
      const req=db.transaction('audio').objectStore('audio').getAll()
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
    })
    for(const {samples,...a} of rows){
      a.buffer=new AudioBuffer({length:samples.length,sampleRate:44100})
      a.buffer.copyToChannel(samples,0)
      for(const c of a.items)c.file=a
      catalog.set(a.id,a)
    }
    activate(catalog.values().next().value)
  }catch{el('stored').textContent='無法開啟本機資料庫，請檢查瀏覽器權限。'}
  finally{files.disabled=source.disabled=el('rec').disabled=false}
}


const settings=['phrase','mode','strength','route','cadence','lang']
function snapshot(){
  const state={radio:radio.checked,active:file?.id}
  for(const id of settings)state[id]=el(id).value
  return state
}
function remember(){
  try{localStorage.setItem('bee-project',JSON.stringify(snapshot()))}catch{}
}
function applySettings(state){
  if(!state)return
  if(catalog.has(state.active))activate(catalog.get(state.active))
  for(const id of settings){
    const field=el(id)
    if(typeof state[id]!=='string')continue
    if(field.options && !Array.from(field.options).some(o=>o.value===state[id]))continue
    field.value=state[id].slice(0,250)
  }
  radio.checked=state.radio!==false
  mode.onchange()
}
for(const id of [...settings,'radio','assets'])el(id).addEventListener(id==='assets'?'change':'input',remember)
mix.addEventListener('click',remember)
const libraryReady=restore().then(()=>{
  try{applySettings(JSON.parse(localStorage.getItem('bee-project')))}catch{}
})

// Versioned header, followed by mono 44.1 kHz Float32 PCM blocks.
el('backup').onclick=()=>{
  const rows=[], blocks=[]
  for(const a of catalog.values()){
    rows.push({name:a.name,id:a.id,length:a.buffer.length,
      items:a.items.map(({file,...item})=>item)})
    blocks.push(a.buffer.getChannelData(0))
  }
  const header=new TextEncoder().encode(JSON.stringify({version:1,rows,state:snapshot()}))
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([new Uint32Array([header.length]),header,...blocks]))
  link.download='bumblebee-voice.bee'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
el('loadBackup').onchange=async e=>{
  const archive=e.target.files[0]
  if(!archive)return
  e.target.value=''
  const invalid=()=>{throw Error('Invalid backup')}
  try{
    const size=new DataView(await archive.slice(0,4).arrayBuffer()).getUint32(0,true)
    if(size>16*1024*1024)invalid()
    let pos=4+size
    const {version,rows,state}=JSON.parse(await archive.slice(4,pos).text())
    if(version!==1||!Array.isArray(rows))invalid()
    const incoming=new Map()
    for(const {id,name,length,items} of rows){
      if(!/^[a-f0-9]{64}$/.test(id)||typeof name!=='string'||!Number.isSafeInteger(length)||
        length<1||pos+length*4>archive.size||!Array.isArray(items))invalid()
      const samples=new Float32Array(await archive.slice(pos,pos+length*4).arrayBuffer())
      pos+=length*4
      if(!samples.every(Number.isFinite))invalid()
      const buffer=new AudioBuffer({length,sampleRate:44100})
      buffer.copyToChannel(samples,0)
      const a={id,name,buffer,items:[]}
      for(const {label,start,end,kind,confidence} of items){
        if(typeof label!=='string'||!clean(label)||!Number.isFinite(start)||!Number.isFinite(end)||
          start<0||end<=start||end>buffer.duration+.000001)invalid()
        a.items.push({file:a,key:clean(label),label,start,end,kind,
          confidence:Number.isFinite(confidence)?confidence:1})
      }
      incoming.set(id,a)
    }
    if(pos!==archive.size)invalid()
    let count=0
    for(const [id,a] of incoming){
      if(catalog.has(id))continue
      catalog.set(id,a)
      persist(a)
      count++
    }
    activate(file||catalog.values().next().value)
    applySettings(state)
    remember()
    say('還原 '+count+' 個素材，略過 '+(rows.length-count)+' 個重複檔案。')
  }catch{say('備份格式錯誤或檔案不完整。')}
}
