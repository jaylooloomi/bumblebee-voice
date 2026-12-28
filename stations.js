// Timing marks in seconds refer to the six dry voice recordings.
const stationsData = [
  ['tv','新聞女主播','映像管電視 · 沉穩播報',[0,.68,1.24,1.89]],
  ['walkie','巡邏警員','對講機 · 短促通報',[0,1.27,2.26,4]],
  ['fm','FM 男 DJ','深夜音樂台 · 低沉近講',[0,.59,1.02,1.68]],
  ['am','AM 播報員','復古收音機 · 戲劇式咬字',[0,.70,1.37,2.34]],
  ['orbit','太空女領航員','軌道通訊 · 數位脈衝',[0,.93,1.71,3.01]],
  ['stadium','球場主播','看台擴音器 · 激昂叫喊',[0,1.20,2.21,4.22]]
]
const presets = [
  {name:'城市切台',preview:'demo.wav',sample:'sample.wav',cast:stationsData.slice(0,3)},
  {name:'跨時空切台',preview:'encore.wav',sample:'encore-dry.wav',cast:stationsData.slice(3)}
]
const words=['I wish','to stay','with the boy']
for(const preset of presets){
  preset.cuts=[0]
  preset.cast.forEach(([,,,marks],i)=>{
    preset.cuts.push(Math.round((preset.cuts[i]+marks[i+1]-marks[i])*100)/100)
  })
}
