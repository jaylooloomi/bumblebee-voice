// The display language and the two speech models are independent.
const landingText=(()=>{
  const locales=['zh-TW','en','ja','ko']
  const menu=document.getElementById('uiLang')
  const strings={
    'title':['Bumblebee Voice · Radio Remix','Bumblebee Voice · ラジオミックス','Bumblebee Voice · 라디오 리믹스'],
    'nav a[href="#features"]':['Features','機能紹介','기능 소개'],
    'nav .cta':['DJ Mixer','DJミキサー','DJ 믹서'],
    'h1':['Your line,','声をつないで','목소리를 모아'],
    'h1 em':['remixed.','君の言葉に。','한마디로.'],
    '.lead':['Type in English or Taiwanese Mandarin. The top 10 voices take turns.','英語か台湾華語で入力。上位10人がランダムに読み上げます。','영어나 대만 중국어로 입력하세요. 상위 10명이 무작위로 돌아가며 읽어요.'],
    '#again':['Remix','再抽選','다시 뽑기'],
    '#save':['Save','保存','저장'],
    '#share':['Share','共有','공유'],
    '.heading h2':['Demos','試聴','샘플'],
    '.heading a':['All 30 voices ↗','全30人 ↗','전체 30명 ↗'],
    '#voices summary':['30 voices by distinctiveness · Play a sample','声の個性ランキング全30人 · タップで試聴','목소리 개성 순위 30명 · 눌러서 듣기'],
    '#voices p':['Ranked by pitch and spectrum in the selected language’s recordings, including radio effects. A greater average distance from the three closest voices means a higher rank. ★ marks the default top 10.','選択した言語の収録音声をピッチと周波数分布で比較。最も近い3人との平均距離が大きい順です。放送効果を含む参考値で、★は初期設定の上位10人です。','선택한 언어의 녹음에서 채널 효과를 포함한 음높이와 주파수 분포를 비교했어요. 가장 비슷한 세 목소리와의 평균 거리가 멀수록 순위가 높아요. ★는 기본으로 선택되는 상위 10명이에요.'],
    '#compare h2':['City Mix · Transitions','街のラジオ · 切替音','도시 라디오 · 전환 효과'],
    '#compare p':['Same English line, same cast. Compare manual tuning with three earlier transitions.','同じ英語のセリフと声で、手動チューニングと従来の3つの切替音を聴き比べましょう。','같은 영어 대사와 목소리로 수동 튜닝과 기존 전환 효과 세 가지를 비교해 보세요.'],
    '#features a:first-child small':['01 / MIX　WEB','01 / MIX　ウェブ版','01 / MIX　웹'],
    '#features a:first-child h2':['Four tracks, one scene.','4トラックで会話を作る','네 트랙으로 만드는 대화'],
    '#features a:first-child p':['Alternate two voices, add transitions and ambience, adjust each track and export a WAV.','2人の声を交互に並べて、切替音と環境音を追加。各音量を調整し、WAVで保存できます。','두 목소리 사이에 전환 효과를 넣고 배경음을 추가하세요. 각 트랙의 음량을 조절해 WAV로 저장할 수 있어요.'],
    '#features a:first-child b':['Open mixer ↗','ミキサーを開く ↗','믹서 열기 ↗'],
    '#features a:nth-child(2) small':['02 / LABS　BETA','02 / LABS　BETA','02 / LABS　BETA'],
    '#features a:nth-child(2) h2':['Reply with your clips.','音声素材で答える','내 녹음으로 답하기'],
    '#features a:nth-child(2) p':['Set up replies in your browser and type a question to play one. Voice input and AI replies require local installation.','ブラウザで質問と回答を登録し、質問を入力すると音声で再生。音声入力とAI回答にはローカル版が必要です。','브라우저에 질문과 답을 등록하고 질문을 입력해 답을 들으세요. 음성 입력과 AI 답변은 로컬 설치가 필요해요.'],
    '#features a:nth-child(2) b':['LABS ↗','LABS ↗','LABS ↗'],
    '#ai small':['03 / REWRITE　LOCAL','03 / REWRITE　ローカル版','03 / REWRITE　로컬'],
    '#ai h2':['Missing a word?','足りない言葉を言い換える','빠진 단어가 있나요?'],
    '#ai p':['Local AI suggests wording based on your clips. Check the meaning and missing words before using it. The first run downloads a model.','ローカルAIが素材に合わせて別の表現を提案します。意味と不足語を確認してから採用してください。初回はモデルをダウンロードします。','로컬 AI가 보유한 음성에 맞춰 다른 표현을 제안해요. 적용 전에 의미와 빠진 단어를 확인하세요. 처음에는 모델을 내려받아요.'],
    '#ai b':['Installation guide ↗','インストール方法 ↗','설치 방법 ↗'],
    'footer a':['Bopomo Mandarin · Noncommercial only ↗','中国語モデル Bopomo · 非商用限定 ↗','중국어 모델 Bopomo · 비상업용 ↗'],
    '#castTitle':['Choose voices','声を選ぶ','목소리 선택'],
    '#all':['All voices','全員','전체'],
    '#shortlist':['Top 10','上位10人','상위 10명'],
    '#ok':['Apply','適用','적용']
  }
  const labels={
    '#mode':['演出模式','Performance','演出モード','연출 모드'],
    '#uiLang':['介面語言','Interface language','表示言語','표시 언어'],
    '#lang':['配音語言','Voice language','読み上げ言語','음성 언어'],
    '#line':['台詞','Your line','セリフ','대사'],
    '#dismiss':['取消','Cancel','キャンセル','취소'],
    '.repo':['GitHub 專案（另開分頁）','GitHub project (new tab)','GitHub（新しいタブ）','GitHub 프로젝트 (새 탭)']
  }
  const messages={
    undo:['復原','Undo','元に戻す','실행 취소'],
    redo:['重做','Redo','やり直す','다시 실행'],
    resetMix:['重設','Reset','リセット','초기화'],
    edit:['編輯','Edit','編集','편집'],
    loop:['循環','Loop','ループ','반복'],
    gain:['音量','Volume','音量','음량'],
    gap:['停頓','Pause','間隔','간격'],
    voiceChoice:['指定角色','Choose a voice','声を選ぶ','목소리 선택'],
    segments:['逐段試聽與換角','Preview & swap voices','区間ごとに試聴・変更','구간별 듣기 및 목소리 변경'],
    listen:['試聽這一段','Preview segment','この区間を試聴','이 구간 듣기'],
    lock:['鎖定這段配音','Lock this voice','この声を固定','이 목소리 고정'],
    unlock:['解除鎖定','Unlock this voice','固定を解除','고정 해제'],
    replace:['這段換個角色','Swap this voice','この声を変更','이 목소리 바꾸기'],
    lockedAll:['所有片段都已鎖定，請先解鎖要重抽的片段。','All segments are locked. Unlock a segment to remix it.','すべての区間が固定されています。変更したい区間の固定を解除してください。','모든 구간이 고정됐어요. 다시 뽑을 구간의 고정을 해제하세요.'],
    noAlternative:['沒有其他角色可換，請在角色選單多選幾位。','No other voice available. Select more voices to swap.','ほかに使える声がありません。声の選択画面で候補を追加してください。','다른 목소리가 없어요. 목소리 선택에서 후보를 더 추가하세요.'],
    en:['English','English','英語','영어'],
    tw:['台灣華語','Mandarin','台湾華語','대만 화어'],
    mandarin:['台灣華語','Taiwanese Mandarin','台湾華語','대만 중국어'],
    chosen:['自選 {n} 人','{n} voices','{n}人選択','{n}명 선택'],
    count:['已選 {n} 位，僅使用勾選的角色','Only the {n} selected voices will be used.','選択した{n}人の声のみを使用します。','선택한 {n}명의 목소리만 사용해요.'],
    empty:['預設依語言從前 10 名抽選，勾選可指定角色。','Defaults to the top 10. Pick voices to customize.','初期設定は上位10人です。声を指定できます。','기본값은 상위 10명이에요. 직접 선택할 수도 있어요.'],
    cinematic:['電影切台','Cinematic','シネマ','시네마'],
    chaos:['瘋狂搜台','Chaos','カオス','카오스'],
    vintage:['復古電波','Vintage','レトロ','레트로'],
    core:['機械覺醒','Core','機械覚醒','기계 각성'],
    prompt:['按播放立即試聽，改寫台詞或重抽可換一組聲音','Play instantly, or edit the line or remix to change voices.','再生ですぐに試聴。セリフの変更や再抽選で別の声に。','바로 듣거나 대사를 바꾸고 다시 뽑아 보세요.'],
    length:['請輸入 1 至 12 段台詞。','Enter 1 to 12 segments.','セリフは1〜12区間で入力してください。','대사를 1~12개 구간으로 입력하세요.'],
    init:['初始化中','Starting','準備中','준비 중'],
    loading:['下載 ','Loading ','読込中 ','로딩 중 '],
    scan:['掃描頻道','Scanning','選局中','탐색 중'],
    pause:['暫停播放','Pause','一時停止','일시 정지'],
    replay:['重播','Replay','もう一度再生','다시 재생'],
    resume:['繼續播放','Resume','再生を再開','이어서 재생'],
    stop:['取消合成','Cancel synthesis','合成を中止','합성 취소'],
    play:['隨機配音並播放','Remix and play','声を選んで再生','무작위 음성 재생'],
    '跨時空切台':['跨時空切台','Time Warp','時空ラジオ','시간 여행'],
    '城市切台':['城市切台','City Mix','街のラジオ','도시 라디오'],
    '鋼芯真聲':['鋼芯真聲','Steel Voice','鋼の声','강철 보이스'],
    tuning:['調頻中 · 預錄試聽','Tuning · Recorded demo','選局中 · 収録サンプル','튜닝 중 · 녹음 샘플'],
    press:['請按下方播放鍵','Press play below','下の再生ボタンを押してください','아래 재생 버튼을 눌러 주세요'],
    stopping:['正在取消…','Canceling…','中止中…','취소 중…'],
    useTw:['請輸入繁體中文，或切換至 English。','Use Traditional Chinese or switch to English.','繁体字中国語を入力するか、英語に切り替えてください。','중국어 번체를 입력하거나 영어로 전환하세요.'],
    useEn:['請輸入英文，或切換至台灣華語。','Use English or switch to Taiwanese Mandarin.','英語を入力するか、台湾華語に切り替えてください。','영어를 입력하거나 대만 중국어로 전환하세요.'],
    loadTw:['首次載入台灣華語模型，約 75 MB…','Loading Taiwanese Mandarin · 75 MB on first use…','台湾華語を読み込み中 · 初回約75 MB…','대만 중국어 모델 로딩 중 · 처음 약 75 MB…'],
    loadEn:['首次載入英文模型，約 110 MB…','Loading English · 110 MB on first use…','英語を読み込み中 · 初回約110 MB…','영어 모델 로딩 중 · 처음 약 110 MB…'],
    speaking:['配音中 ','Voicing ','合成中 ','합성 중 '],
    failed:['合成失敗，請檢查連線後再試。','Synthesis failed. Check your connection and try again.','合成できませんでした。接続を確認してください。','합성 실패. 연결을 확인하고 다시 시도하세요.'],
    playback:['無法播放，請再試一次。','Playback failed. Try again.','再生できません。もう一度お試しください。','재생하지 못했어요. 다시 시도하세요.'],
    downloaded:['已下載 WAV，可直接分享檔案。','WAV downloaded and ready to share.','WAVを保存しました。ファイルを共有できます。','WAV를 저장했어요. 파일을 공유할 수 있어요.'],
    share:['請下載 WAV 後分享。','Download the WAV to share it.','WAVを保存して共有してください。','WAV를 저장한 뒤 공유하세요.'],
    dial:['手轉調頻 · 新版','Manual tuning','手動チューニング','수동 튜닝'],
    dialInfo:['接點雜訊、旋鈕掃頻與弱訊號，交替快慢','Static, tuning sweeps and fading reception at varying speeds.','ノイズと周波数の変化、弱い電波を緩急をつけて再現。','잡음, 주파수 이동, 약한 신호가 다양한 속도로 섞여요.'],
    snap:['A　短促切台','A　Quick cut','A　即時切替','A　빠른 전환'],
    snapInfo:['人聲分開，短雜訊填補空隙','Brief static fills the gap between voices.','声と声の間に短いノイズ。','목소리 사이를 짧은 잡음으로 채워요.'],
    sweep:['B　旋鈕掃頻','B　Dial sweep','B　ダイヤル選局','B　주파수 이동'],
    sweepInfo:['重疊 24 ms，頻率滑過接點','24 ms overlap with a frequency sweep.','24 msの重なりと周波数の変化。','24 ms 동안 겹치며 주파수가 바뀌어요.'],
    drift:['C　弱訊號','C　Weak signal','C　弱い電波','C　약한 신호'],
    driftInfo:['重疊 52 ms，斷訊後重新接收','52 ms overlap with signal loss and recovery.','52 ms重ね、電波が途切れて復帰。','52 ms 동안 겹치며 신호가 끊겼다 돌아와요.']
  }
  const bindings=Object.entries(strings).map(([selector,translations])=>{
    const el=document.querySelector(selector)
    const node=Array.from(el.childNodes).find(n=>n.nodeType===3&&n.data.trim())
    return [node,[node.data,...translations]]
  })
  function text(key,n){
    const index=locales.indexOf(document.documentElement.lang)
    const value=(messages[key]||labels[key])?.[index]??key
    return n==null?value:value.replace('{n}',n)
  }
  function apply(code){
    const index=Math.max(0,locales.indexOf(code))
    document.documentElement.lang=menu.value=locales[index]
    for(const [node,values] of bindings)node.data=values[index]
    for(const key of Object.keys(labels))document.querySelector(key).setAttribute('aria-label',text(key))
    for(const option of document.querySelectorAll('#mode option'))option.text=text(option.value)
    const lang=document.getElementById('lang')
    lang.options[0].text=text('en')
    lang.options[1].text=text('mandarin')
    document.getElementById('language').textContent=text(lang.value)
    document.getElementById('sampleLang').textContent=text(lang.value).toUpperCase()
  }
  let saved
  try{saved=localStorage.getItem('bee-ui-lang')}catch{}
  apply(saved)
  menu.addEventListener('change',()=>{
    apply(menu.value)
    try{localStorage.setItem('bee-ui-lang',menu.value)}catch{}
    document.dispatchEvent(new Event('landinglocale'))
  })
  return text
})()
