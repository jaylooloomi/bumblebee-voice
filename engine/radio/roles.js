// IDs stay the same across UI languages, voice rankings and audio files.
const roleName=(()=>{
  const labels={
    tv:['News Anchor','ニュースキャスター','뉴스 앵커'],
    walkie:['Patrol Cop','警察官','순찰 경찰'],
    fm:['FM DJ','FM DJ','FM DJ'],
    am:['AM Host','AMアナ','AM 진행자'],
    orbit:['Space Guide','宇宙航法士','우주 항법사'],
    stadium:['Sportscaster','実況アナ','스포츠 중계'],
    shop:['Shop Host','通販司会者','쇼호스트'],
    weather:['Forecaster','気象予報士','기상 캐스터'],
    night:['Night Host','深夜ラジオDJ','심야 DJ'],
    nature:['Doc Narrator','記録映像の語り','다큐 해설'],
    trailer:['Trailer Voice','予告ナレーター','예고편 내레이션'],
    ad:['Retro Ad','レトロCM','복고 광고'],
    pilot:['Fighter Pilot','戦闘機乗り','전투기 조종사'],
    chief:['Commander','司令官','지휘관'],
    rescue:['Firefighter','消防士','소방관'],
    tower:['Tower Control','管制官','관제사'],
    cab:['Taxi Driver','タクシー運転手','택시 기사'],
    sub:['Sub Operator','潜水艦通信士','잠수함 통신병'],
    west:['Cowboy','カウボーイ','카우보이'],
    boss:['Mob Boss','マフィアのボス','조직 보스'],
    sir:['British Lady','英国淑女','영국 숙녀'],
    panic:['Panic Voice','怯える通行人','놀란 행인'],
    hero:['Hero','熱血ヒーロー','열혈 영웅'],
    lab:['Mad Scientist','怪博士','괴짜 박사'],
    toon:['Cartoon','アニメキャラ','만화 캐릭터'],
    rock:['Rock Star','ロック歌手','록 가수'],
    rap:['Rapper','ラッパー','래퍼'],
    market:['Store PA','店内放送','매장 방송'],
    metro:['Subway PA','地下鉄放送','지하철 방송'],
    auto:['Car AI','車載AI','차량 AI']
  }
  const defaults=new Map(stationsData.map(([id,name])=>[id,name]))
  return id=>{
    let lang
    try{lang=localStorage.getItem('bee-ui-lang')}catch{}
    lang=lang||globalThis.document?.documentElement.lang||'zh-TW'
    const column=['en','ja','ko'].indexOf(lang)
    return labels[id]?.[column]||defaults.get(id)||id
  }
})()
