// Retain the real select as the form value, focus target and change-event source.
;(() => {
  const menu=document.createElement('div')
  menu.id='bee-menu'
  menu.setAttribute('role','listbox')
  if ('showPopover' in menu) menu.popover='manual'
  menu.hidden=true
  document.body.append(menu)
  let field, active, search='', last=0
  const enabled=s=>s instanceof HTMLSelectElement && !s.multiple && s.size<=1 && !s.matches(':disabled')
  function close(){
    if(!field)return
    if(menu.hidePopover&&menu.matches(':popover-open'))menu.hidePopover()
    menu.hidden=true
    field.removeAttribute('aria-activedescendant')
    field.removeAttribute('aria-controls')
    field.removeAttribute('aria-expanded')
    field=null
    menu.replaceChildren()
  }
  function highlight(i){
    const row=menu.children[i]
    if(!row||row.matches('[aria-disabled=true]'))return
    menu.children[active]?.classList.remove('current')
    active=i
    row.classList.add('current')
    field.setAttribute('aria-activedescendant',row.id)
    row.scrollIntoView({block:'nearest'})
  }
  function open(s){
    close()
    if(!s.options.length)return
    s.focus({preventScroll:true})
    field=s
    active=-1
    search=''
    s.setAttribute('aria-expanded','true')
    s.setAttribute('aria-controls',menu.id)
    menu.setAttribute('aria-label',s.getAttribute('aria-label')||s.title||s.name||s.id||s.className)
    for(const option of s.options){
      const row=document.createElement('div')
      row.id='bee-option-'+option.index
      row.setAttribute('role','option')
      row.setAttribute('aria-selected',option.selected)
      row.setAttribute('aria-disabled',option.matches(':disabled')||option.hidden)
      row.hidden=option.hidden
      row.textContent=option.label
      menu.append(row)
    }
    const r=s.getBoundingClientRect(), w=document.documentElement.clientWidth
    const below=innerHeight-r.bottom-14, above=r.top-14
    const up=below<Math.min(315,s.length*43+14)&&above>below
    Object.assign(menu.style,{width:Math.min(w-16,Math.max(r.width,s.id==='uiLang'?154:216))+'px',
      maxHeight:Math.min(345,up?above:below)+'px',
      top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto'})
    menu.style.left=Math.max(8,Math.min(r.left,w-8-parseFloat(menu.style.width)))+'px'
    menu.hidden=false
    menu.showPopover?.()
    highlight(s.selectedIndex)
    if(active<0)highlight([...menu.children].findIndex(e=>e.getAttribute('aria-disabled')==='false'))
  }
  function choose(i){
    const s=field
    if(!s||!s.options[i]||s.options[i].matches(':disabled')||s.options[i].hidden)return
    close()
    if(s.selectedIndex===i)return
    s.selectedIndex=i
    for(const type of ['input','change'])s.dispatchEvent(new Event(type,{bubbles:true}))
  }
  document.addEventListener('pointerdown',e=>{
    if(field&&!menu.contains(e.target)&&field!==e.target)close()
  },true)
  document.addEventListener('mousedown',e=>{
    if(enabled(e.target)||menu.contains(e.target))e.preventDefault()
  },true)
  document.addEventListener('click',e=>{
    if(enabled(e.target)){
      e.preventDefault()
      if(field===e.target)close()
      else open(e.target)
    }
  },true)
  menu.onclick=e=>{
    if(e.target.parentNode===menu)choose([...menu.children].indexOf(e.target))
  }
  document.addEventListener('keydown',e=>{
    const s=e.target
    if(!enabled(s)||e.ctrlKey||e.metaKey||e.isComposing)return
    const k=e.key
    if(k==='Tab'){close();return}
    if(!field&&k==='Escape')return
    if(!['Enter',' ','F4','Escape','Home','End','PageUp','PageDown','ArrowDown','ArrowUp'].includes(k)&&k.length!==1)return
    e.preventDefault()
    e.stopPropagation()
    if(k==='Escape')return close()
    if(['Enter',' ','F4'].includes(k))return field?choose(active):open(s)
    if(!field)open(s)
    if(!field)return
    const ids=[...menu.children].flatMap((r,i)=>r.getAttribute('aria-disabled')==='true'?[]:[i])
    const delta={ArrowUp:-1,ArrowDown:1,Home:-Infinity,End:Infinity,PageUp:-7,PageDown:7}[k]
    if(delta)highlight(ids[Math.max(0,Math.min(ids.length-1,ids.indexOf(active)+delta))])
    else{
      search=(Date.now()-last<650?search:'')+k.toLowerCase()
      last=Date.now()
      highlight(ids.find(i=>s.options[i].label.toLowerCase().startsWith(search)))
    }
  },true)
  document.addEventListener('focusout',e=>{if(field===e.target)close()},true)
  window.addEventListener('blur',close)
  window.addEventListener('resize',close)
  window.addEventListener('scroll',e=>{if(e.target!==menu)close()},true)
})()
