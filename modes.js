// Each render owns its filter history. Delay taps read the unprocessed signal.
const modes = {
  fm: ['FM 收音機','柔和壓縮、輕微漂移和底噪。'],
  tv: ['映像管電視','小喇叭中頻、電源嗡聲和短反射。'],
  clean: ['原音', '保留素材音色，適合核對剪接點。'],
  phone: ['老電話', '縮小頻寬，凸顯中頻對白。'],
  walkie: ['對講機', '窄頻加上飽和失真，適合任務通訊。'],
  robot: ['機械蜂', '用 42 Hz 環形調變加入金屬震動。'],
  pixel: ['像素遊戲', '降低取樣精度與更新率，模擬早期遊戲音效。'],
  tape: ['舊磁帶', '柔化高頻，加入細微的音高漂移。'],
  hall: ['地下隧道', '三道逐漸減弱的回聲，拉開空間感。'],
  chorus: ['雙人合聲', '疊加微幅變調的副聲，增加厚度。'],
  tremolo: ['脈衝訊號', '每秒八次音量起伏，適合科幻廣播。']
}

function processor(mode, mix, rate, random=Math.random) {
  const circle = Math.PI*2/rate
  const history = new Float32Array(rate)
  const low = 1-Math.exp(-circle*(mode==='walkie'?2400:3400))
  const high = 1-Math.exp(-circle*(mode==='walkie'?500:320))
  let i=0, bass=0, smooth=0, held=0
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
      case 'fm':
        smooth+=low*(x-smooth)
        y=.78*Math.tanh(2*smooth)*(.96+.04*Math.cos(2*t))+.008*(random()-.5)
        break
      case 'tv':
        bass+=high*(x-bass)
        smooth+=low*(x-bass-smooth)
        y=.8*Math.tanh(2*smooth)+.14*delay(.013)+.008*Math.sin(60*t)
        break
      case 'phone':
      case 'walkie':
        bass+=high*(x-bass)
        smooth+=low*(x-bass-smooth)
        y=mode==='phone'?smooth:Math.tanh(4*smooth)*.8
        break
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
