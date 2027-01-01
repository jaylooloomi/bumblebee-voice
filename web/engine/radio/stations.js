// Timing marks in seconds refer to the six dry voice recordings.
const stationsData = [
  ['tv','新聞女主播','映像管電視 · 沉穩播報',[0,.68,1.24,1.89]],
  ['walkie','巡邏警員','對講機 · 短促通報',[0,1.27,2.26,4]],
  ['fm','FM 男 DJ','深夜音樂台 · 低沉近講',[0,.59,1.02,1.68]],
  ['am','AM 播報員','復古收音機 · 戲劇式咬字',[0,.70,1.37,2.34]],
  ['orbit','太空女領航員','軌道通訊 · 數位脈衝',[0,.93,1.71,3.01]],
  ['stadium','球場主播','看台擴音器 · 激昂叫喊',[0,1.20,2.21,4.22]]
]
const groups=['原始六台','廣播電視','無線通訊','戲劇角色','娛樂生活']
stationsData.push(
  ["shop","購物台主持人","飛快推銷"],
  ["weather","天氣預報員","明亮上揚"],
  ["night","深夜女主播","貼耳輕語"],
  ["nature","紀錄片旁白","細膩沉靜"],
  ["trailer","預告片旁白","低音重擊"],
  ["ad","復古廣告","俐落重音"],
  ["pilot","戰機飛行員","急促回報"],
  ["chief","軍方指揮官","強勢號令"],
  ["rescue","消防救難員","喘息催促"],
  ["tower","機場塔台","冷靜短句"],
  ["cab","計程車司機","粗聲快語"],
  ["sub","潛艇通訊員","沉聲通報"],
  ["west","西部牛仔","悠長拖腔"],
  ["boss","黑幫老大","沙啞低吼"],
  ["sir","英倫淑女","文雅克制"],
  ["panic","驚恐路人","短句 · I wish to stay"],
  ["hero","熱血英雄","堅定高喊"],
  ["lab","怪博士","古怪頓挫"],
  ["toon","卡通角色","誇張跳音"],
  ["rock","搖滾歌手","粗礪嘶喊"],
  ["rap","饒舌歌手","重拍咬字"],
  ["market","超市廣播","慢條斯理"],
  ["metro","地鐵廣播","清晰分節"],
  ["auto","車載AI","平穩電子音"]
)
const presets = [
  {name:'城市切台',preview:'demo.wav',sample:'sample.wav',cast:stationsData.slice(0,3)},
  {name:'跨時空切台',preview:'encore.wav',sample:'encore-dry.wav',cast:stationsData.slice(3,6)}
]
const words=['I wish','to stay','with the boy']
for(const preset of presets){
  preset.cuts=[0]
  preset.cast.forEach(([,,,marks],i)=>{
    preset.cuts.push(Math.round((preset.cuts[i]+marks[i+1]-marks[i])*100)/100)
  })
}
const twWords=['全員注意','鎖定目標','出發']
const twPresets=presets.map((preset,i)=>({
  ...preset,preview:'tw-'+preset.preview,words:twWords,
  sample:i?'tw-encore-dry.wav':'tw-sample-dry.wav',
  cuts:i?[0,1.05,2.05,3.05]:[0,.92,2.03,3.05]
}))

const voiceRanks={"en": ["boss", "walkie", "trailer", "night", "stadium", "tower", "toon", "am", "ad", "chief", "tv", "nature", "sub", "auto", "rock", "cab", "fm", "rescue", "orbit", "west", "rap", "market", "sir", "hero", "weather", "pilot", "panic", "metro", "lab", "shop"], "tw": ["walkie", "pilot", "panic", "metro", "chief", "auto", "toon", "stadium", "am", "ad", "sub", "market", "rock", "lab", "hero", "night", "west", "rescue", "boss", "shop", "tv", "sir", "rap", "orbit", "trailer", "fm", "cab", "weather", "tower", "nature"]}
