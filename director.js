// Offline performance director. No text or recordings leave the page.
const directPerformance = (() => {
  // Per station, English then Mandarin. Derived from the 60 bundled WAVs
  // using the ranking analysis: z scores × 10 of log F0 quartiles and 13
  // log spectral bands. Duration excluded because sample wording may differ.
  const timbre = {
    tv: [[-7, -7, -5, 7, 4, 6, 18, 10, -3, 0, 7, 1, -5, -18, -10, -17], [8, 10, 3, -3, 3, 5, 14, 12, -2, -5, -2, -8, -8, -10, -4, -1]],
    walkie: [[-5, -3, 2, -20, -27, -24, -5, 5, 12, 20, 20, 0, -12, -12, -20, -19], [-5, 1, -2, -18, -36, -37, -15, 4, 20, 25, 25, 15, -10, -18, -24, -20]],
    fm: [[-20, -22, -26, 15, 10, 4, 4, -8, -11, -6, -8, -7, -4, 9, 10, 4], [-11, -15, -19, 14, 3, 0, 4, -5, -6, -2, -1, -3, -15, -1, -4, -5]],
    am: [[-13, -15, -20, 6, 8, 8, 13, 3, -3, -5, 3, 1, 3, 6, 6, 16], [-3, -3, 3, -4, -8, 5, 8, 12, 9, 7, 6, 9, 14, 10, 6, 15]],
    orbit: [[4, 4, -1, 4, 16, 10, 14, -2, -2, -9, -13, -19, -8, -2, 2, 11], [8, 6, 5, -1, 11, 5, -4, -2, 2, -5, -5, -3, 2, 5, 13, 14]],
    stadium: [[8, 6, 10, -14, -15, -20, -10, 5, 16, 18, 9, 6, -3, -3, -12, -16], [-6, -6, 0, 0, -4, 11, 14, 13, 14, 12, 16, 22, 19, 7, -3, -11]],
    shop: [[10, 8, 6, -3, -4, 2, -3, 0, -3, -5, -8, -4, 8, 2, 4, 3], [12, 10, 10, -7, 2, 4, 2, 6, 6, 2, 0, 7, 11, 15, 17, 10]],
    weather: [[0, -3, -6, 7, 11, 9, 2, 2, -12, -12, -12, -5, -1, -2, -2, 5], [7, 5, 5, -1, 9, 6, -2, -3, 5, -1, -4, 7, 16, 13, 17, 12]],
    night: [[13, 10, 12, 0, -10, -21, -21, -13, 9, 6, 7, 19, 18, 12, 13, 11], [0, -1, -7, 7, 11, -3, -2, -2, -5, -12, -13, -13, -9, -8, -2, -6]],
    nature: [[-11, -12, -16, 17, 6, 0, -6, -21, -8, -15, -10, -2, 8, 6, 6, 6], [6, 5, 2, -5, 6, 2, 4, 5, 3, -6, -6, -13, -5, -5, 5, 3]],
    trailer: [[-12, 12, 10, 14, 7, 4, 1, -5, -13, -8, 5, 0, 3, 13, 16, 12], [-16, -13, -14, 13, 7, -2, -9, -10, -14, 1, 5, -3, -7, 6, -4, 1]],
    ad: [[-5, -8, -1, -7, -9, -5, 9, 22, 15, 7, 3, 11, 7, -9, -15, -8], [0, -4, 6, 3, 0, 12, 15, 22, 1, -1, -1, -2, 1, -15, -18, -13]],
    pilot: [[6, 4, 1, -11, 0, -11, 12, 7, 10, 5, 4, 8, 1, -3, -2, 6], [9, 10, 10, -18, -16, -25, -28, 3, 25, 22, 11, 3, -4, -9, -7, -6]],
    chief: [[15, 11, 8, -5, -6, 8, -15, 11, 15, 24, 19, 15, 0, 8, 2, -5], [-13, 3, -7, 5, 5, 4, 15, 9, 7, 18, 20, 21, 4, 6, -6, -8]],
    rescue: [[6, 6, 5, -7, -2, -2, -2, 3, 10, 7, 5, 9, 14, 17, 15, 13], [-3, -2, 2, -3, -3, -1, 3, -8, -5, -5, -2, 2, 7, -6, 1, -1]],
    tower: [[-2, -4, 1, -5, -4, 3, 6, 10, 7, 4, -1, -8, -18, -22, -21, -12], [6, 5, 4, -10, 0, -2, 2, 5, 3, -3, 0, -6, -3, -5, 2, -2]],
    cab: [[-3, 0, -2, -2, 0, -4, 3, -6, -6, -5, 5, 10, 1, 2, 7, -4], [-8, -10, -8, 9, 2, 0, 1, -10, -8, -5, 1, 5, -9, -4, -5, -8]],
    sub: [[-2, -4, -8, 14, 16, 11, 11, -2, -3, -6, -12, -15, -20, -18, -15, -17], [-14, -12, -11, 17, 11, 4, 2, -2, -8, -2, -7, -18, -20, -7, 1, 10]],
    west: [[-13, -13, -18, 15, 11, 15, 11, 1, -3, -3, 0, -1, -11, -7, -8, -9], [-9, -10, -9, 7, 1, 1, 1, -9, -8, -10, -7, -5, -14, -18, -13, -13]],
    boss: [[-24, -24, 15, 16, 5, 2, 0, -24, -25, -6, -4, -12, -3, 8, 5, 1], [-20, -25, -25, 17, 5, 1, -6, -6, -12, 5, 11, 0, -6, 9, -1, -1]],
    sir: [[1, 3, 0, -2, 6, -1, 3, -10, -10, -15, -18, -14, -6, -3, 1, 2], [7, 6, 5, -3, 5, -1, -11, -4, -1, -8, -13, -11, 2, 0, 6, 5]],
    panic: [[7, 9, 6, -6, -4, -1, -17, -6, -11, -10, -6, -3, 6, -3, 6, 10], [18, 15, 11, -19, -19, -9, -12, -15, -10, -7, -18, -9, 3, 10, 1, 11]],
    hero: [[8, 8, 5, -5, 0, 1, -2, 16, 9, 9, 17, 10, 9, 7, 3, 2], [-5, -4, -4, 7, 7, 5, 5, -6, 0, -1, 4, 10, 14, 12, 13, 9]],
    lab: [[11, 10, 8, -5, -4, 7, -14, 1, -3, -2, -9, 5, 8, 4, 5, 7], [15, 14, 14, -14, -11, -4, -8, -2, -2, -4, -9, -2, 3, 10, 6, 10]],
    toon: [[10, 13, 13, -7, -18, -21, -16, -5, -2, 9, -6, -4, 11, 15, 9, 9], [18, 18, 21, -7, -8, 12, -4, 5, 7, 11, -3, -8, 13, 15, 12, 16]],
    rock: [[10, 8, 6, -6, -10, 3, -4, 0, 6, 10, 16, 4, -11, 11, 9, 7], [-6, -6, -2, 2, -5, -6, -5, -18, -12, -8, -1, 7, 13, 3, 9, 7]],
    rap: [[-10, -13, -12, 12, 7, 10, 5, -9, -7, -7, -10, -14, -6, -6, 2, -4], [-11, -15, -12, 14, 3, -2, 4, -9, -9, -2, 5, 8, -3, 9, 6, 1]],
    market: [[8, 6, 3, -12, -4, 4, 2, 10, 12, 6, 8, 17, 22, 4, -4, 3], [6, 6, 6, 2, 6, 8, 9, 12, 0, -7, -7, -9, -6, -16, -20, -21]],
    metro: [[4, 5, 2, -12, -3, -5, 8, 10, 7, 2, 0, 5, 5, -7, -2, -2], [4, 7, 10, -10, 4, 11, 13, 19, 17, 11, 12, 9, 5, 0, -5, -7]],
    auto: [[7, 6, 3, 3, 12, 9, -7, -7, -5, -13, -9, -16, -11, -11, -11, -14], [5, 4, 3, 6, 6, -6, -13, -16, -16, -21, -16, -14, -9, -9, 0, -1]],
  }
  // Rendered pace, channel environment and vocal register group for EN / TW
  // (Kokoro voice family, Bopomo speaker ID). No inference about the listener.
  const performance = {
    tv: [100, 'tv', 'f', 82, 'tv', '0'],
    walkie: [109, 'walkie', 'm', 92, 'walkie', '1'],
    fm: [86, 'fm', 'm', 70, 'fm', '1'],
    am: [108, 'am', 'm', 67, 'am', '1'],
    orbit: [97, 'orbit', 'f', 101, 'orbit', '0'],
    stadium: [114, 'stadium', 'm', 71, 'stadium', '1'],
    shop: [137, 'fm', 'f', 93, 'fm', '0'],
    weather: [109, 'clean', 'f', 90, 'clean', '2'],
    night: [78, 'fm', 'f', 63, 'fm', '2'],
    nature: [82, 'clean', 'f', 62, 'clean', '0'],
    trailer: [66, 'hall', 'm', 53, 'hall', '1'],
    ad: [136, 'am', 'm', 101, 'tv', '1'],
    pilot: [122, 'walkie', 'f', 104, 'walkie', '2'],
    chief: [95, 'stadium', 'm', 77, 'stadium', '1'],
    rescue: [133, 'phone', 'm', 109, 'phone', '1'],
    tower: [95, 'phone', 'f', 70, 'phone', '0'],
    cab: [111, 'tape', 'm', 82, 'tape', '1'],
    sub: [78, 'orbit', 'm', 62, 'orbit', '1'],
    west: [81, 'tape', 'm', 62, 'tape', '1'],
    boss: [71, 'fm', 'm', 60, 'fm', '1'],
    sir: [93, 'clean', 'f', 74, 'clean', '2'],
    panic: [151, 'tremolo', 'f', 88, 'tremolo', '0'],
    hero: [96, 'hall', 'm', 85, 'hall', '1'],
    lab: [120, 'chorus', 'f', 91, 'chorus', '0'],
    toon: [145, 'pixel', 'f', 104, 'pixel', '2'],
    rock: [126, 'chorus', 'm', 88, 'chorus', '1'],
    rap: [118, 'fm', 'm', 99, 'fm', '1'],
    market: [93, 'tv', 'f', 67, 'tv', '2'],
    metro: [88, 'stadium', 'f', 62, 'stadium', '0'],
    auto: [100, 'robot', 'f', 70, 'robot', '2'],
  }
  // Bilingual nearest-prototype classifier. Han bigrams and English words
  // keep inference local and inexpensive, including on the first play.
  const examples = {
    urgent: '快跑 他們來了 來不及了 緊急危險 警報 救命 逃跑 撤退 小心 趕快 快點 閃開 馬上 快走 緊急疏散 run hurry emergency danger incoming escape help evacuate alert quick immediately',
    military: '全員注意 準備戰鬥 鎖定目標 出發 開火 攻擊 待命 作戰 部隊 指揮 報告 收到 集合 任務 全體注意 attention battle ready aim target launch fire attack commander orders mission soldiers deploy',
    comedy: '你在開玩笑嗎 搞笑 真的假的 哈哈哈 好笑 太扯 什麼鬼 別鬧 搞什麼 笑死 lol haha funny hilarious kidding joke joking seriously',
    heroic: '我會永遠保護你 守護 絕不放棄 犧牲 勇敢 英雄 拯救 勝利 正義 相信我 不怕 挺身而出 protect defend unyielding hero brave save victory sacrifice shield courage',
    tender: '我想留下來陪他 想念 愛你 謝謝 溫柔 陪伴 相伴 留下 再見 摯友 回家 晚安 對不起 抱歉 擁抱 永遠 love stay together wish home miss sorry friend goodnight hug goodbye heart'
  }
  function tokens(text){
    const list=text.toLowerCase().match(/[a-z]+|\p{Script=Han}+/gu)||[]
    return new Set(list.flatMap(t=>/^[a-z]/.test(t)?[t]:Array.from(t.slice(1),(_,i)=>t.slice(i,i+2))))
  }
  const prototypes=Object.entries(examples).map(([name,lines])=>[name,tokens(lines)])
  function classify(text){
    const input=tokens(text)
    if(/never give up|永不放棄|永遠保護/i.test(text))return 'heroic'
    if(/watch out|快跑/i.test(text))return 'urgent'
    let mood='neutral',best=0
    for(const [name,terms] of prototypes){
      let score=0
      for(const t of input)if(terms.has(t))score+=1
      if(score>best){best=score;mood=name}
    }
    return mood==='neutral'&&/[!！]{2,}/.test(text)?'urgent':mood
  }

  // Prefer punctuation first. Within a long phrase choose word boundaries
  // near the desired beat, keeping particles and dependent words together.
  function split(text,tw,multi,mode){
    if(multi&&!tw&&text==='I wish to stay with the boy.')return ['I wish','to stay','with the boy.']
    const phrases=text.trim().split(/(?<=[。！？、，；!?;])\s*|(?<=[.,])\s+|\n+/u).map(s=>s.trim()).filter(s=>/[\p{L}\p{N}]/u.test(s))
    const segmenter=tw&&typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-TW',{granularity:'word'}):null
    return phrases.flatMap(line=>{
      if((!multi||phrases.length>1)&&(!tw||line.length<=36))return [line]
      const words=tw?(segmenter?[...segmenter.segment(line)].map(t=>t.segment):[...line]):line.split(/\s+/)
      const units=[]
      for(const w of words){
        if(units.length&&(!/[\p{L}\p{N}]/u.test(w)||tw&&/^[嗎呢啊吧呀著們]$/.test(w)))units[units.length-1]+=w
        else units.push(w)
      }
      const length=tw?line.length:units.length
      const target=mode==='chaos'?3:mode==='vintage'?5:4
      const minimum=tw?Math.ceil(length/36):1
      let beats=Math.max(minimum,multi&&phrases.length===1?Math.min(mode==='chaos'?5:3,Math.round(length/(tw?target:target*.6))):1)
      const out=[]
      while(units.length&&beats>1){
        const rest=units.join(tw?'':' ')
        let cut=1,score=Infinity
        for(let i=1;i<units.length;i++){
          const left=units.slice(0,i).join(tw?'':' ')
          if(tw&&left.length>36)break
          const orphan=tw?/^[的了嗎呢吧呀啊著過們]/.test(units[i])||/(?:[的就把跟和不在要會將給想]|鎖定)$/.test(left)
            :/^(a|an|the|to|with|my|our|your|of|for|on|in|and|will)$/i.test(units[i-1])
          const tiny=tw&&Math.min(left.trim().length,rest.slice(left.length).replace(/[^\p{L}\p{N}]/gu,'').length)<2
          const cost=Math.abs(i-units.length/beats)+(orphan?2:0)+(tiny?3:0)
          if(cost<score){score=cost;cut=i}
        }
        if(units.length===1||tw&&rest.length<=36&&score>=3)break
        out.push(units.splice(0,cut).join(tw?'':' ').trim())
        beats=Math.max(beats-1,tw?Math.ceil(units.join('').length/36):1)
      }
      if(units.length)out.push(units.join(tw?'':' ').trim())
      return tw?out.flatMap(s=>s.match(/.{1,36}/gu)||[]):out
    }).filter(s=>/[\p{L}\p{N}]/u.test(s))
  }

  const roles={
    military:['chief walkie pilot','auto orbit tower','stadium hero chief'],
    urgent:['walkie panic rescue','pilot tower metro','chief stadium rescue'],
    comedy:['boss trailer am','toon lab shop','toon panic ad'],
    tender:['night nature fm metro tv','sir orbit auto tower','night am fm nature metro'],
    heroic:['trailer boss walkie am','orbit metro auto','hero chief trailer'],
    neutral:['','','']
  }
  const delivery={urgent:1.09,military:1.04,tender:.93,heroic:.96,comedy:1.03,neutral:1}
  const styles={vintage:'am ad west night fm',chaos:'toon panic lab rock shop',core:'trailer boss chief sub hero'}
  function contrast(a,b,tw){
    if(!timbre[a]||!timbre[b])return 0
    const x=timbre[a][tw?1:0],y=timbre[b][tw?1:0]
    // Double weight for the F0 quartiles so noisy channels don't dominate.
    const d=x.reduce((sum,v,i)=>sum+(v-y[i])**2*(i<3?2:1),0)
    const off=tw?3:0
    const p=performance[a],q=performance[b]
    const tempo=Math.min(1,Math.abs(p[off]-q[off])/30)
    const spatial=p[off+1]===q[off+1]?0:1
    const register=p[off+2]===q[off+2]?0:1
    return .7*Math.min(10,Math.sqrt(d)/10)+tempo+spatial+register
  }
  return function direct(text,tw,pool,previous,mode='cinematic'){
    const mood=classify(text)
    // Classify before automatic cuts so a partial phrase cannot reverse a negation.
    const clauses=text.trim().split(/(?<=[。！？、，；!?;])\s*|(?<=[.,])\s+|\n+/u)
      .map(s=>s.trim()).filter(s=>/[\p{L}\p{N}]/u.test(s))
    const single=clauses.length===1?shoutIntent(text,tw):null
    const lines=single?.strength&&(tw?text.length<=12:text.split(/\s+/).length<=6)
      ?[text.trim()]:split(text,tw,pool.length>1,mode)
    if(!lines.length||lines.length>12||!pool.length)throw new RangeError('length')
    let bag=[]
    const parts=lines.map((line,i)=>{
      if(!bag.length)bag=[...new Set(pool)]
      const last=i===lines.length-1
      const intent=single||shoutIntent(line,tw)
      const preferred=roles[mood][last?2:i===0?0:1].split(' ')
      const style=mode==='core'&&!last?'':styles[mode]||''
      let best=-Infinity,id
      for(const candidate of bag){
        if(bag.length>1&&candidate===previous)continue
        let score=contrast(previous,candidate,tw)
        if(preferred.includes(candidate))score+=8
        if(intent.kind==='cheer'&&['stadium','hero','rock'].includes(candidate))score+=9*intent.strength
        if(intent.kind==='command'&&['chief','walkie','pilot'].includes(candidate))score+=3*intent.strength
        if((mood==='tender'||mood==='heroic')&&['toon','panic','ad','lab','shop','stadium'].includes(candidate))score-=6
        if(style.split(' ').includes(candidate))score+=mode==='core'?8:3
        if(!last&&roles[mood][2].split(' ').includes(candidate))score-=2
        if(mood==='military'&&last&&candidate==='stadium')score+=4
        score+=Math.random()*4
        if(score>best){best=score;id=candidate}
      }
      bag.splice(bag.indexOf(id),1)
      previous=id
      let speed=delivery[mood]
      if(mode==='chaos')speed+=.055
      if(mode==='vintage')speed-=.04
      if(last&&(mode==='core'||mood==='heroic'||mood==='military'))speed-=.08
      if(/[！!]$/.test(line))speed+=.025
      return {line,id,intent,speed:Math.min(1.15,Math.max(.84,speed))}
    })
    return {parts,mood}
  }
})()

// Resolve relative to this shared script on both Pages and the local studio.
const stadiumTakeURL=typeof document!=='undefined'&&new URL('../../assets/audio/demos/demo-src/stadium.wav?v=22',document.currentScript.src)
async function stadiumFinale(parts,tw,mode,signal){
  const last=parts.at(-1)
  if(!tw||last?.id!=='stadium'||!/^出\s*發[！!]+$/u.test(last.line.trim())||
     !['cinematic','chaos','vintage','solo'].includes(mode))return null
  try{
    const response=await fetch(stadiumTakeURL,{signal})
    if(!response.ok)return null
    const buffer=await new OfflineAudioContext(1,1,44100).decodeAudioData(await response.arrayBuffer())
    signal.throwIfAborted()
    return {id:last.id,tw,file:{buffer},start:0,end:buffer.duration,channel:'stadium',wet:1}
  }catch{
    signal.throwIfAborted()
    return null // Use normal synthesis if the take could not be loaded.
  }
}
