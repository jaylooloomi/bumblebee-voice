// Each render owns its filter history. Delay taps read the unprocessed signal.
const modes = {
  am: ['復古 AM','中頻集中、類比飄移與沙沙底噪。'],
  orbit: ['太空通訊','短延遲、數位取樣與金屬調變。'],
  stadium: ['球場廣播','遠端擴音器與看台反射。'],
  fm: ['FM 收音機','寬頻人聲、低頻厚度與動態壓縮。'],
  tv: ['映像管電視','箱體共鳴、房間反射與微弱電源嗡聲。'],
  clean: ['原音', '保留素材音色，適合核對剪接點。'],
  phone: ['老電話', '縮小頻寬，凸顯中頻對白。'],
  walkie: ['對講機', '窄頻限幅、收訊短音與底噪。'],
  steel: ['鋼芯真聲','保留咬字，疊加降調副聲、金屬振動與短殘響。'],
  robot: ['機械蜂', '用 42 Hz 環形調變加入金屬震動。'],
  pixel: ['像素遊戲', '降低取樣精度與更新率，模擬早期遊戲音效。'],
  tape: ['舊磁帶', '柔化高頻，加入細微的音高漂移。'],
  hall: ['地下隧道', '三道逐漸減弱的回聲，拉開空間感。'],
  chorus: ['雙人合聲', '疊加微幅變調的副聲，增加厚度。'],
  tremolo: ['脈衝訊號', '每秒八次音量起伏，適合科幻廣播。']
}

// Two-pole Butterworth sections, shared by offline rendering and AudioWorklet.
function filterSection(rate,hz,highPass=false,q=Math.SQRT1_2){
  const angle=2*Math.PI*hz/rate
  const cos=Math.cos(angle), alpha=Math.sin(angle)/(2*q)
  const den=1+alpha
  const b0=(highPass?1+cos:1-cos)/(2*den)
  const b1=(highPass?-2:2)*b0
  const a1=-2*cos/den, a2=(1-alpha)/den
  let s1=0,s2=0
  return x=>{
    const y=b0*x+s1
    s1=b1*x-a1*y+s2
    s2=b0*x-a2*y
    return y
  }
}

function processor(mode, mix, rate, random=Math.random) {
  const circle = Math.PI*2/rate
  const history = new Float32Array(rate)
  const low = 1-Math.exp(-circle*(mode==='walkie'?2400:3400))
  const high = 1-Math.exp(-circle*(mode==='walkie'?500:320))
  let i=0, bass=0, smooth=0, held=0
  const radio=mode==='walkie'
  const lowCut=filterSection(rate,radio?740:260,true)
  const highCut=filterSection(rate,radio?2460:mode==='fm'?14000:3800)
  const bodyFilter=filterSection(rate,mode==='fm'?165:720,false,mode==='fm' ? .707 : 2.2)
  const post=filterSection(rate,670,true)
  const speaker=filterSection(rate,2630)
  const attack=1-Math.exp(-1/(rate*.005)), release=1-Math.exp(-1/(rate*.095))
  let envelope=0
  function delay(seconds){
    const p=(i+rate-seconds*rate)%rate
    const j=Math.floor(p)
    return history[j]+(history[(j+1)%rate]-history[j])*(p-j)
  }
  return x=>{
    history[i%rate]=x
    const t=i*circle
    let y=x
    switch(mode){
      case 'am': {
        const carrier=highCut(lowCut(x))
        y=.66*Math.tanh(2.6*carrier)*(.87+.13*Math.sin(3*t))+.019*(random()-.5)
        break
      }
      case 'orbit': {
        const filtered=highCut(x)
        if(i%4===0)held=Math.round(90*filtered)/90
        y=.8*held*(.8+.2*Math.cos(57*t))+.26*delay(.083)
        break
      }
      case 'stadium': {
        const room=x+.56*delay(.114)+.37*delay(.186)+.22*delay(.306)
        y=.78*Math.tanh(1.65*highCut(lowCut(room)))
        break
      }
      case 'fm': {
        // Wide bandwidth, close-mic bass and slow-release compression.
        const voice=highCut(x)
        const body=bodyFilter(voice)
        envelope+=(Math.abs(voice)-envelope)*(Math.abs(voice)>envelope?attack:release)
        y=.92*Math.tanh((voice+body*.45)*1.7/(1+envelope*1.8))
        break
      }
      case 'tv': {
        // Early reflections feeding a small resonant cabinet.
        const room=x+.52*delay(.029)+.33*delay(.061)+.21*delay(.104)
        const cone=highCut(lowCut(room))
        y=.54*Math.tanh(1.4*(cone+.48*bodyFilter(cone)))+.004*Math.sin(2*60*t)
        break
      }
      case 'walkie': {
        // Band-limit before and after the limiter. The high-pass also colours squelch.
        const rf=highCut(lowCut(x))
        const hiss=(random()-.5)*(i<.048*rate ? .22 : .013)
        const chirp=i<.055*rate ? .13*Math.sin(1580*t)*Math.sin(Math.PI*i/(.055*rate)):0
        y=.56*speaker(post(Math.tanh(7*rf)+hiss+chirp))
        break
      }
      case 'phone':
        bass+=high*(x-bass)
        smooth+=low*(x-bass-smooth)
        y=smooth
        break
      case 'steel': {
        // Two crossfaded delay ramps lower the double by about three semitones.
        const phase=(i*3.2/rate)%1, other=(phase+.5)%1
        const w=.5-.5*Math.cos(phase*2*Math.PI)
        const deep=delay(.009+.05*phase)*w+delay(.009+.05*other)*(1-w)
        const shell=highCut(x+.46*delay(.013)+.28*delay(.031))
        const ring=shell*(.23*Math.cos(34*t)+.13*Math.cos(73*t))
        y=.74*Math.tanh(1.55*(.83*x+.62*deep+ring+.19*delay(.068)+.1*delay(.123)))
        break
      }
      case 'robot': y=x*Math.cos(42*t);break
      case 'pixel':
        if(i%6===0) held=Math.round(x*32)/32
        y=held
        break
      case 'tape':
        smooth+=low*(delay(.003+.0015*Math.sin(1.3*t))-smooth)
        y=smooth
        break
      case 'hall': y=.62*x+.3*delay(.12)+.18*delay(.24)+.1*delay(.36);break
      case 'chorus': y=.65*x+.35*delay(.019+.004*Math.sin(.85*t));break
      case 'tremolo': y=x*(.6+.4*Math.cos(8*t));break
    }
    i++
    return x+mix*(y-x)
  }
}
globalThis.makeEffect=processor
