document.querySelectorAll('.localOnly').forEach(s=>s.hidden=localAI)
el('amplitude').onchange=()=>{if(file)draw()}
el('quickTrack').onclick=()=>{
  el('insert').click()
  el('tracks').scrollIntoView()
}
const demoPresets=[...presets,...twPresets]
const demoPicker=el('preset')
const initialVoice=new URLSearchParams(location.search).get('voice')
stationsData.forEach(([id,name],i)=>{
  demoPicker.add(new Option(name,id))
  if(id===initialVoice)demoPicker.selectedIndex=demoPresets.length+i
})
const requestedDemo=['city','encore','tw-city','tw-encore'].indexOf(initialVoice)
if(requestedDemo>=0)demoPicker.selectedIndex=requestedDemo
demoPicker.onchange=()=>{
  el('demoLoad').textContent=demoPicker.selectedIndex<demoPresets.length?'載入示範並拼句':'載入單人配音'
}
demoPicker.onchange()
libraryReady.then(()=>{el('demoLoad').disabled=false})
el('demoLoad').onclick=async()=>{
  if(files.disabled)return
  el('demoLoad').disabled=true
  try{
    const preset=demoPresets[demoPicker.selectedIndex]
    if(!preset){
      const id=demoPicker.value
      const response=await fetch('assets/audio/roles/en/'+id+'.wav')
      if(!response.ok)throw Error()
      const audio=new File([await response.blob()],id+'.wav',{type:'audio/wav'})
      const line=id==='panic'?'I wish to stay':'I wish to stay with the boy'
      const lyrics=new File(['[00:00.00]'+line],id+'.lrc')
      source.value='lyrics'
      source.onchange()
      if(!await importAudio([audio,lyrics]))throw Error()
      phrase.value=line+'.'
      el('route').value=''
      mode.value='clean'
      mode.onchange()
      mixFrom(file.items)
      el('demoInfo').textContent='已加入完整配音，可剪輯或加入音軌。'
      return
    }
    const response=await fetch('assets/audio/demos/'+preset.sample)
    if(!response.ok)throw Error()
    const audio=new File([await response.blob()],preset.sample,{type:'audio/wav'})
    const lrc=preset.cuts.map((t,i)=>'[00:'+t.toFixed(2).padStart(5,'0')+']'+((preset.words||words)[i]||'')).join('\n')
    const lyrics=new File([lrc],preset.sample.replace('.wav','.lrc'))
    source.value='lyrics'
    source.onchange()
    if(!await importAudio([audio,lyrics]))throw Error()
    phrase.value=preset.words?'全員注意，鎖定目標，出發！':'I wish to stay with the boy.'
    el('route').value=preset.cast.map(c=>c[0]).join(',')
    strength.value=100
    mode.onchange()
    el('cadence').value='1'
    radio.checked=true
    mixFrom(file.items)
    el('demoInfo').textContent='示範已加入。可調整各段音色，或將拼句加入音軌。'
    phrase.scrollIntoView({block:'center'})
  }catch{el('demoInfo').textContent='示範載入失敗，請重新整理再試。'}
  finally{el('demoLoad').disabled=false}
}

function groupMissing(path){
  const groups=[]
  for(const item of path){
    const prev=groups.at(-1)
    if(item.missing && prev?.missing && item.position===prev.position+prev.missing.length){
      prev.missing+=item.missing
    }else groups.push({...item})
  }
  return groups
}
function offerGaps(container,path,sentence){
  container.replaceChildren()
  for(const word of new Set(path.filter(c=>c.missing).map(c=>c.missing))){
    const btn=document.createElement('button')
    btn.textContent='● 補錄「'+word+'」'
    btn.onclick=()=>punchIn(word,sentence)
    container.append(btn)
  }
}

let cancelPunch=()=>{}
window.addEventListener('pagehide',()=>cancelPunch())
async function punchIn(word,sentence){
  const modal=el('punch'), finish=el('finishGap'), state=el('punchState')
  if(files.disabled||recorder||speech){say('請先完成目前錄音或匯入');return}
  interrupt()
  stopPreview()
  stopDesk()
  el('player').pause()
  el('promptWord').textContent='補錄「'+word+'」'
  state.textContent='正在要求麥克風權限…'
  finish.disabled=true
  el('cancelGap').disabled=false
  modal.showModal()
  let stream, take, timer, cancelled=false
  const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
  cancelPunch=()=>{
    cancelled=true
    if(take?.state==='recording')take.stop()
    release()
    modal.close()
  }
  el('cancelGap').onclick=cancelPunch
  modal.oncancel=e=>{e.preventDefault();if(!el('cancelGap').disabled)cancelPunch()}
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(cancelled){release();return}
    const chunks=[]
    take=new MediaRecorder(stream)
    take.ondataavailable=e=>chunks.push(e.data)
    take.onstop=async()=>{
      release()
      if(cancelled)return
      el('cancelGap').disabled=true
      finish.disabled=true
      state.textContent='正在加入素材庫…'
      const recording=new File(chunks,'補錄-'+word+'.webm',{type:take.mimeType})
      const ok=await importAudio([recording],word)
      if(!ok){
        state.textContent='錄音無法解碼，請取消後再試。'
        el('cancelGap').disabled=false
        return
      }
      source.value='lyrics'
      source.onchange()
      phrase.value=sentence
      phrase.oninput()
      modal.close()
      mix.click()
      phrase.scrollIntoView({block:'center'})
    }
    take.start()
    state.textContent='錄音中，請說出缺詞。最長 30 秒，將依提示文字標記。'
    finish.disabled=false
    finish.onclick=()=>{if(take.state==='recording')take.stop()}
    timer=setTimeout(()=>finish.click(),30000)
  }catch{
    release()
    state.textContent='無法錄音，請允許麥克風存取或改用手動標記。'
  }
}

// Keep the actual rendered clips so replay is independent of later library edits.
let journal=[], historyDB
function updateLog(){
  el('log').replaceChildren()
  for(const entry of journal){
    const row=document.createElement('div')
    const text=document.createElement('p')
    text.textContent='你　'+entry.text+'\n電台　'+entry.reply
    row.append(text)
    if(entry.blob){
      const button=document.createElement('button')
      button.textContent='▶ 重播'
      button.onclick=async()=>{
        const id=startTurn()
        dialogue.textContent='正在重播　'+entry.reply
        responseAudio=new Audio(URL.createObjectURL(entry.blob))
        try{await responseAudio.play()}catch{if(id===turn)dialogue.textContent='重播失敗'}
      }
      row.append(button)
    }
    el('log').append(row)
  }
}
function saveLog(){
  updateLog()
  if(!historyDB)return
  const tx=historyDB.transaction('turns','readwrite')
  tx.onabort=()=>el('logNote').textContent='儲存失敗，請確認瀏覽器空間。'
  tx.objectStore('turns').put(journal,'recent')
}
function logTurn(text,reply,blob){
  journal.unshift({text,reply,blob})
  journal.length=Math.min(20,journal.length)
  saveLog()
}
let wiped=false
el('wipe').onclick=()=>{
  if(!confirm('清除本機對話文字及重播音檔？'))return
  interrupt()
  wiped=true
  lastReply=''
  journal=[]
  saveLog()
}
function openJournal(){
  const request=indexedDB.open('bee-conversations',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('turns')
  request.onerror=()=>el('logNote').textContent='對話只保留在本次頁面。'
  request.onsuccess=()=>{
    const db=request.result
    const read=db.transaction('turns').objectStore('turns').get('recent')
    read.onsuccess=()=>{
      historyDB=db
      const changed=wiped||journal.length>0
      if(!wiped)journal=journal.concat(read.result||[]).slice(0,20)
      if(changed)saveLog()
      else updateLog()
    }
  }
}
try{openJournal()}catch{el('logNote').textContent='對話只保留在本次頁面。'}
