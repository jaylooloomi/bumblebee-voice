// Keep one copy of each control so audio, shortcuts and undo share the same state.
;(()=>{
  const face=document.querySelector('#tracks .face')
  const patch=document.querySelector('.timelineBox .patch')
  const [clips,atmos]=patch.children
  const play=el('bounce'),pause=el('pauseDecks')
  const start=play.onclick
  let resumeAt=null
  pause.onclick=()=>{
    resumeAt=Math.max(...channels.map(d=>d.p))
    stopDesk()
  }
  play.onclick=async event=>{
    // Programmatic demo loads and edits always start from zero.
    if(!event.isTrusted||resumeAt===null||!prepared)return start()
    if(!await readyDesk())return
    const seek=resumeAt??0
    channels.forEach(d=>send(d,{seek:Math.min(seek,d.length),running:d.length>seek,touch:false}))
    resumeAt=null
  }
  function sync(){
    const running=channels.some(d=>d.running)
    if(running||!prepared)resumeAt=null
    if(pause.hidden!==running)return
    pause.hidden=!running
    play.hidden=running
  }
  new MutationObserver(sync).observe(el('clock'),{childList:true})
  sync()
  function button(parent,id){
    const b=document.createElement('button')
    b.id=id
    parent.append(b)
    return b
  }
  const restart=button(face,'restartMix')
  restart.innerHTML='<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 3h2v14H3zm4 7 10-7v14z"/></svg>'
  restart.onclick=()=>{resumeAt=null;start()}
  face.append(el('recordMix'),el('takeClock'))
  const openExport=button(face,'openExport')
  const tray=document.createElement('div')
  tray.className='wavTray'
  tray.id='wavTray'
  const take=button(tray,'exportTake')
  tray.prepend(el('exportMix'),el('master').querySelector('small'))
  face.after(tray)
  take.onclick=()=>el('takeSave').click()
  function refreshTake(){take.disabled=!el('takeSave').hasAttribute('href')}
  new MutationObserver(refreshTake).observe(el('takeSave'),{attributes:true,attributeFilter:['href']})
  refreshTake()
  const actions=document.createElement('div')
  actions.className='patchButtons'
  document.querySelector('.strip').insertBefore(actions,el('back'))
  const add=button(actions,'patchClips'),bed=button(actions,'patchAtmos')
  function disclosure(btn,panel,id,other){
    panel.id=id
    btn.setAttribute('aria-controls',id)
    const show=value=>{
      panel.hidden=!value
      btn.setAttribute('aria-expanded',String(value))
    }
    show(false)
    btn.onclick=()=>{
      if(other?.getAttribute('aria-expanded')==='true')other.click()
      show(panel.hidden)
    }
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.stopPropagation();show(false);btn.focus()}
    })
  }
  disclosure(openExport,tray,'wavTray')
  disclosure(add,clips,'clipActions',bed)
  disclosure(bed,atmos,'ambientActions',add)
  el('flat').innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4v5h5M3 9a7 7 0 1 1 1 5"/></svg> EQ'
  function labels(){
    const i=['zh-TW','en','ja','ko'].indexOf(el('uiLang').value)
    const t=(...v)=>v[i]||v[0]
    const hint=(b,text)=>{b.title=text;b.setAttribute('aria-label',text)}
    hint(restart,t('四軌從頭播放','Restart all tracks','全トラックを最初から再生','전체 처음부터 재생'))
    hint(el('flat'),t('重設 EQ 與淡化','Reset EQ and crossfade','EQ とフェーダーをリセット','EQ 및 페이더 재설정'))
    play.textContent=t('播放','Play','再生','재생')
    pause.textContent=t('Ⅱ 暫停','Ⅱ Pause','Ⅱ 一時停止','Ⅱ 일시 정지')
    openExport.textContent=t('↓ 匯出','↓ Export','↓ 書き出し','↓ 내보내기')
    take.textContent=t('現場錄音 WAV','Live take WAV','ライブ録音 WAV','라이브 녹음 WAV')
    add.textContent=t('＋ 片段','＋ Clip','＋ クリップ','＋ 클립')
    bed.textContent=t('＋ 環境音','＋ Ambience','＋ 環境音','＋ 환경음')
    decks.forEach((d,k)=>d.querySelectorAll('.pads button').forEach((b,n)=>{
      hint(b,'Hot Cue · '+(k?'B':'A')+' · '+t('跳至片段','Jump to clip','クリップへ移動','클립으로 이동')+' '+(n+1))
    }))
  }
  labels()
  el('uiLang').addEventListener('change',labels)
})()
