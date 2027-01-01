// Studio interface labels only. Never change the selected voice or editable text.
;(()=>{
const ui=el('uiLang')
const locales=['zh-TW','en','ja','ko']
const words=new Map()
function add(table){
  for(const row of table.trim().split('\n')){
    const cells=row.split('|')
    words.set(cells[0],cells)
  }
}
add(`
素材庫|Library|素材庫|라이브러리
配音說明與授權|Voice guide & license|音声ガイドと利用条件|음성 안내 및 라이선스
混音台|Mixer|ミキサー|믹서
配音|Voice|音声|보이스
素材|Library|素材|소스
錄音剪輯|Editor|録音編集|녹음 편집
音效拼句|Effects|効果音|효과
改寫|Rewrite|書き換え|재작성
✧ AI 改寫|✧ Rewrite|✧ 書き換え|✧ 재작성
對話|Chat|会話|대화
返回混音台　×|Mixer ×|ミキサーへ ×|믹서로 ×
網頁版支援錄音、標記、剪輯和常用問答。AI 辨識、改寫與語音提問需要|For AI transcription, rewriting or voice input, |AI 文字起こし、書き換え、音声入力には |AI 받아쓰기, 재작성, 음성 질문은
啟動本機版|run locally|ローカル版が必要です|로컬 버전이 필요합니다
角色朗讀|Character voices|キャラクター音声|캐릭터 음성
語言|Speech|言語|언어
角色|Voice|声|역할
演出|Style|演出|연출
自動偵測|Auto|自動検出|자동 감지
台灣華語|Taiwan Mandarin|台湾華語|대만 중국어
中文|Chinese|中国語|중국어
隨機前 10 名|Random top 10|上位10人から選択|상위 10명 무작위
電影切台|Cinematic|シネマ|시네마
瘋狂搜台|Chaos|カオス|카오스
復古電波|Vintage|レトロ|레트로
機械覺醒|Core|機械覚醒|기계 각성
單人朗讀|Solo|ソロ|솔로
經典切台|Classic|クラシック|클래식
戰鬥模式|Action|アクション|액션
情感模式|Emotional|感情的|감성
搞笑模式|Comedy|コメディ|코미디
鋼芯覺醒|Steel core|鋼の覚醒|강철 코어
跨時空切台|Time travel|時空ラジオ|시공간 라디오
繁中或英文 · 預設從各語言辨識度前 10 名抽選，也可指定 30 位角色，聲線與下方預錄示範有別。跨時空固定由 AM → 太空 → 球場接力，指定角色時由該角色開場，逗號、句號或換行可換人。|Enter Chinese or English. Pick a voice or shuffle the top 10. Time travel uses AM → Space → Stadium. Split lines with punctuation or line breaks. Voices may differ from demos.|繁体字中国語か英語を入力。声を指定するか上位10人から抽選。時空ラジオは AM → 宇宙 → 球場の順。句読点や改行で交代します。デモとは声が異なります。|중국어 번체 또는 영어를 입력하세요. 역할을 지정하거나 상위 10명 중 무작위로 선택합니다. 시공간 모드는 AM → 우주 → 경기장 순서입니다. 문장 부호나 줄바꿈으로 구분하세요. 데모와 음성이 다를 수 있습니다.
合成語音|Synthesize|音声合成|음성 합성
取消|Cancel|取消|취소
首次載入中文約 75 MB、英文約 110 MB，台詞在瀏覽器處理。|First download · Chinese 75 MB, English 110 MB. Text stays in your browser.|初回は中国語約75 MB、英語約110 MB。ブラウザー内で処理します。|첫 다운로드 중국어 약 75 MB, 영어 약 110 MB. 브라우저에서 처리합니다.
台灣華語採用|Mandarin uses|台湾華語は|대만 중국어
evan1liu 的 Bopomo|Bopomo by evan1liu|evan1liu の Bopomo|evan1liu의 Bopomo
，三個基礎聲線搭配角色效果。| with three base voices and effects. |の3つの声と効果を使用。| 기반 음성 3개와 효과 사용.
模型限非商用 · CC BY-NC-SA 4.0|Noncommercial model · CC BY-NC-SA 4.0|モデルは非商用限定 · CC BY-NC-SA 4.0|비상업용 모델 · CC BY-NC-SA 4.0
＋ 送到 A 盤|＋ Deck A|＋ デッキ A|＋ 데크 A
＋ 送到 B 盤|＋ Deck B|＋ デッキ B|＋ 데크 B
加入素材庫並試剪|Save and edit|保存して編集|저장 및 편집
下載 WAV|Save WAV|WAV 保存|WAV 저장
下載 WAV ↓|Save WAV ↓|WAV 保存 ↓|WAV 저장 ↓
城市切台|City mix|街角ラジオ|도시 라디오
中文城市切台|City mix · ZH|街角ラジオ・中|도시 라디오 · 중
中文跨時空切台|Time travel · ZH|時空ラジオ・中|시공간 라디오 · 중
載入示範並拼句|Load demo|デモ読込|데모 불러오기
載入單人配音|Load voice|音声読込|음성 불러오기
中英切台 · 30 位角色 · 免麥克風|ZH / EN · 30 voices · No mic|中・英語 · 30人 · マイク不要|중·영 · 30명 · 마이크 불필요
試用會切換目前台詞與頻道，保留你的素材庫。|Replaces the line and channel. Keeps your library.|台詞とチャンネルが変わります。素材は残ります。|대사와 채널만 바뀌고 소스는 유지됩니다.
音樂庫|Audio library|音源ライブラリ|오디오 소스
歌詞拼句|Match lyrics|歌詞で合成|가사 조합
單檔剪輯與 AI 辨識|Edit & transcribe|単体編集と認識|편집 및 AI 인식
一起選取有權使用的音檔與同名同步歌詞，例如 Bee.mp3 和 Bee.lrc。檔案只在本機處理。追加匯入，音訊與標記自動存於此瀏覽器。|Choose licensed audio with matching timed lyrics, e.g. Bee.mp3 and Bee.lrc. Audio and markers stay in your browser.|使用権のある音源と同名の同期歌詞を選択（Bee.mp3 と Bee.lrc）。ブラウザー内に保存します。|사용 권한이 있는 음원과 같은 이름의 동기화 가사를 선택하세요 (Bee.mp3, Bee.lrc). 브라우저에 저장합니다.
備份與還原素材庫|Backup & restore|バックアップと復元|백업 및 복원
備份含素材庫音訊、標記和目前拼句設定，現場錄音請另行下載。還原會追加素材，保留同一檔案的現有標記。請妥善保管。|Includes audio, markers and phrase settings. Save live takes separately. Restoring keeps existing markers.|音源、マーカー、設定を保存。ライブ録音は別途保存。復元時に既存マーカーは保持されます。|음원, 마커, 조합 설정을 저장합니다. 라이브 녹음은 별도로 저장하세요. 복원 시 기존 마커를 유지합니다.
下載備份|Backup|保存|백업
還原|Restore|復元|복원
移除素材|Remove|削除|삭제
STUDIO　/　錄音與剪輯|Record & edit|録音と編集|녹음 및 편집
● 追加錄音|● Record|● 録音|● 녹음
■ 停止並加入素材庫|■ Stop & save|■ 停止・保存|■ 저장
耳機監聽|Monitor|モニター|모니터
關閉監聽|Monitor off|モニター停止|모니터 끄기
請先戴耳機，避免回授|Use headphones|ヘッドホン推奨|헤드폰 사용
波形放大|Wave|波形|파형
縮放|Zoom|ズーム|확대
起點 (秒)|In (s)|開始 (秒)|시작 (초)
終點 (秒)|Out (s)|終了 (秒)|끝 (초)
位置 (秒)|At (s)|位置 (秒)|위치 (초)
秒|s|秒|초
▶ 選區試聽|▶ Preview|▶ 試聴|▶ 미리 듣기
循環|Loop|ループ|반복
＋ 選區加入音軌|＋ Track|＋ トラック|＋ 트랙
匯出選區 WAV|Clip WAV|選択 WAV|구간 WAV
復原|Undo|戻す|실행 취소
全選|Select all|全選択|모두 선택
拖曳波形選取範圍，或輸入秒數。單檔模式只匯出選區。辨識會分析整段錄音。|Drag to select or enter seconds. Export the selection. Transcription uses the full recording.|波形をドラッグするか秒数を入力。選択範囲を出力し、認識は録音全体を対象にします。|파형을 드래그하거나 초 단위로 입력하세요. 선택 구간을 내보내고 전체 녹음을 인식합니다.
需本機版 ·|Local only ·|ローカル版 ·|로컬 전용 ·
AI 逐詞辨識|Transcribe|文字起こし|받아쓰기
輸入或修正選區文字|Edit selection text|選択範囲の文字|구간 텍스트 편집
加入拼句庫|Add clip|追加|추가
用片段拼句|Compose|合成|조합
聲音模式|Voice effect|音声効果|음성 효과
效果強度|Amount|強度|강도
切台音效|Tuning|選局音|튜닝 효과
自然銜接|Natural|自然|자연스럽게
每個片段切台|Every clip|毎回|매 클립
每兩段切台|Every 2 clips|2回ごと|2개마다
每三段切台|Every 3 clips|3回ごと|3개마다
固定音色|Fixed|固定|고정
FM → 電視|FM → TV|FM → TV|FM → TV
電視 → 對講機 → FM|TV → Radio → FM|TV → 無線 → FM|TV → 무전 → FM
AM → 太空 → 球場|AM → Space → Stadium|AM → 宇宙 → 球場|AM → 우주 → 경기장
搜尋與剪輯|Match & edit|検索・編集|검색 및 편집
輸入想說的話…|Enter a line…|台詞を入力…|대사 입력…
搜尋並合成|Find & mix|検索・合成|검색 및 합성
＋ 加入時間軸|＋ Timeline|＋ タイムライン|＋ 타임라인
一般 LRC 以整行剪輯。想拆到單字，請使用帶有逐字時間的增強型 LRC。|LRC splits by line. Use enhanced LRC for words.|単語ごとの編集は拡張 LRC が必要です。|단어별 편집에는 확장 LRC가 필요합니다.
AI 語意改寫|AI rewrite|AI 書き換え|AI 재작성
沿用拼句台詞或在這裡輸入。首次使用會下載約 1.1 GB 的本機模型。請核對數字、否定詞和語意再採用。|Use your line or type here. First use downloads a 1.1 GB model. Check numbers, negatives and meaning.|台詞を使用、または入力。初回モデルは約1.1 GB。数字・否定・意味を確認してください。|기존 대사를 사용하거나 입력하세요. 첫 모델 약 1.1 GB. 숫자, 부정 표현과 의미를 확인하세요.
換個說法…|Rephrase…|言い換え…|다시 표현…
產生改寫|Rewrite|書き換え|재작성
採用並搜尋|Use & find|採用・検索|적용 및 검색
回覆素材|Reply clips|返信用クリップ|답변 클립
先把回覆片段加入素材庫，再設定常用問答。送出相符的問題，就能播放你的片段。|Add clips to the library and set up quick replies. Send a matching question to play your clips.|素材を追加し、定型応答を設定します。登録した質問を送ると音声が流れます。|클립을 추가하고 빠른 답변을 설정하세요. 등록한 질문을 보내면 클립이 재생됩니다.
語音與 AI|Voice & AI|音声と AI|음성 및 AI
語音提問與 AI 自動回覆需要本機版。|Voice input and AI replies require the local app.|音声入力と AI 応答にはローカル版が必要です。|음성 입력과 AI 답변에는 로컬 버전이 필요합니다.
進入實驗|Try it|試してみる|체험하기
在網頁設定常用問答，輸入問題就能播放自己的回覆。麥克風提問與 AI 回答需安裝本機版。|Set up quick replies and play your own clips. Voice input and AI replies require the local app.|定型応答を設定して自分の音声を再生。音声入力と AI 応答にはローカル版が必要です。|빠른 답변을 설정해 내 클립을 재생하세요. 음성 입력과 AI 답변은 로컬 앱이 필요합니다.
大黃蜂對話|Radio chat|ラジオ対話|라디오 대화
先把可用回覆加入素材庫。輸入問題或按一次錄音，再按一次送出。回覆只用你的片段發聲。可設定常用問答，命中時直接播放。|Add replies to the library. Type a question or tap to record and tap again to send. Replies use your clips. Save common replies below.|素材を追加し、質問を入力するか、タップで録音・再タップで送信。素材で返答します。定型応答も設定できます。|소스에 답변을 추가하세요. 질문을 입력하거나 한 번 눌러 녹음하고 다시 눌러 전송하세요. 저장한 클립으로 답변합니다. 자주 쓰는 답변을 설정할 수 있습니다.
問我一句話…|Ask a question…|質問を入力…|질문 입력…
送出|Send|送信|전송
語音提問需本機版 ·|Voice input · local only|音声入力はローカル版|음성 질문은 로컬 전용
● 開始說話|● Speak|● 話す|● 말하기
■ 打斷|■ Stop|■ 停止|■ 중지
清除對話歷史|Clear history|履歴削除|기록 삭제
最近 20 則 · 保存在此瀏覽器|Last 20 · saved locally|最新20件を保存|최근 20개 저장
常用問答設定|Quick replies|定型応答|빠른 답변
每行一組，使用半形等號分隔|One pair per line, separated by =|1行に1組、= で区切る|한 줄에 한 쌍, =로 구분
你好=歡迎回來|Hello=Welcome back|こんにちは=おかえり|안녕=환영해
`)
add(`
DJ 混音台|DJ Mixer|DJミキサー|DJ 믹서
▶ 四軌從頭播放|▶ Play all|▶ 全再生|▶ 모두 재생
Ⅱ 全部暫停|Ⅱ Pause|Ⅱ 一時停止|Ⅱ 일시 정지
▶ 雙台示範|▶ Demo|▶ デモ|▶ 데모
● 現場錄製|● Record|● ライブ録音|● 라이브 녹음
■ 停止錄製|■ Stop|■ 録音停止|■ 녹음 중지
重新命名|Rename|名前変更|이름 변경
＋ A 盤|＋ A|＋ A|＋ A
＋ B 盤|＋ B|＋ B|＋ B
刪除|Delete|削除|삭제
停止錄製後自動儲存在此瀏覽器|Auto-saved in this browser when recording stops.|録音停止時にブラウザーに自動保存。|녹음 종료 시 브라우저에 자동 저장합니다.
重設 EQ 與淡化|Reset EQ & fade|EQ・フェード初期化|EQ 및 페이드 초기화
時間軸|Timeline|タイムライン|타임라인
復原編輯|Undo|元に戻す|실행 취소
＋ 波形選區|＋ Clip|＋ 選択|＋ 구간
＋ 拼句結果|＋ Mix|＋ 合成|＋ 조합
窗邊雨聲|Rain|雨音|빗소리
車內引擎|Engine|エンジン|엔진
電台底噪|Static|ノイズ|잡음
▶ 試聽|▶ Listen|▶ 試聴|▶ 듣기
■ 停止|■ Stop|■ 停止|■ 중지
＋ 環境軌|＋ Bed|＋ 環境音|＋ 배경음
更新|Apply|更新|적용
移除|Remove|削除|삭제
下載時間軸 WAV|Save mix WAV|ミックス WAV 保存|믹스 WAV 저장
套用目前設定，不含現場搓碟動作|Current settings only. Excludes live scratching.|現在の設定のみ。スクラッチ操作は含みません。|현재 설정만 적용하며 라이브 스크래치는 제외합니다.
停止並加入拼句|Stop & add|停止・追加|중지 및 추가
對白 A|Deck A|デッキ A|데크 A
對白 B|Deck B|デッキ B|데크 B
轉場|FX|効果音|전환
環境|Bed|環境音|배경음
靜音|Mute|消音|음소거
音量|Level|音量|음량
手轉調頻|Tuning|選局|튜닝
播放|Play|再生|재생
暫停|Pause|停止|정지
成品|Mix|全体|전체
檢視範圍|View|範囲|구간
個片段|clips|クリップ|클립
請先載入素材|Load a clip first|素材を読み込んでください|먼저 소스를 불러오세요
請先搜尋並合成|Find and mix first|先に検索・合成してください|먼저 검색 및 합성을 실행하세요
請先載入雙台示範或加入片段|Load the demo or add a clip.|デモか素材を追加してください。|데모 또는 클립을 추가하세요.
此定位鍵尚未對應片段|Empty cue|キュー未設定|빈 큐
軌尚無片段|is empty|は空です|트랙이 비어 있습니다
儲存中…|Saving…|保存中…|저장 중…
已儲存於此瀏覽器|Saved locally|保存済み|저장됨
已儲存在此瀏覽器|Saved locally|保存済み|저장됨
個素材|assets|素材|소스
段|clips|件|개
已加入|Added|追加|추가
盤|deck|デッキ|데크
秒處|s|秒|초
示範已加入。可調整各段音色，或將拼句加入音軌。|Demo loaded. Adjust voices or add the mix to a track.|デモを読み込みました。声を調整するかトラックに追加できます。|데모를 불러왔습니다. 음색을 조절하거나 트랙에 추가하세요.
已加入完整配音，可剪輯或加入音軌。|Voice loaded. Edit or add to a track.|音声を編集またはトラックに追加できます。|음성을 편집하거나 트랙에 추가하세요.
選一個音檔即可套用效果，無需歌詞。素材會自動儲存在此瀏覽器。|Choose audio to apply effects without lyrics. Auto-saved locally.|歌詞なしで音声効果を適用。ブラウザーに自動保存。|가사 없이 오디오에 효과를 적용합니다. 브라우저에 자동 저장됩니다.
套用效果|Apply effect|効果を適用|효과 적용
請輸入文字|Enter text|文字を入力|텍스트 입력
解碼中…|Decoding…|デコード中…|디코딩 중…
請先輸入台詞|Enter a line first|台詞を入力してください|대사를 입력하세요
請輸入繁體中文，英文請分開合成。|Use Traditional Chinese. Generate English separately.|繁体字中国語を入力し、英語は別に生成してください。|중국어 번체를 입력하세요. 영어는 별도로 합성하세요.
請輸入英文台詞，最多 240 字元。|Enter English, up to 240 characters.|英語を240文字以内で入力。|영어를 240자 이내로 입력하세요.
載入台灣華語模型與注音詞典…|Loading Mandarin model and dictionary…|台湾華語モデルと辞書を読込中…|대만 중국어 모델 및 사전 로딩 중…
正在載入朗讀引擎…|Loading voice engine…|音声読込中…|음성 엔진 로딩 중…
下載語音模型|Downloading model|モデル読込中|모델 다운로드
合成|Generating|生成中|합성 중
已取消。|Canceled.|取り消しました。|취소됨.
合成失敗。請檢查網路與可用記憶體，或縮短台詞後再試。|Check your connection and memory or try a shorter line.|通信とメモリを確認するか、台詞を短くしてください。|연결과 메모리를 확인하거나 짧은 대사로 다시 시도하세요.
已停止|Stopped|停止中|중지됨
▶ 重播|▶ Replay|▶ 再生|▶ 재생
本機模型處理中…|Processing locally…|ローカル処理中…|로컬 처리 중…
無法載入本機 AI，請確認已安裝相依套件、模型並以 python studio.py 啟動。|Local AI unavailable. Install dependencies and models, then run python studio.py.|モデルと依存関係を導入し python studio.py を実行してください。|모델과 패키지를 설치한 후 python studio.py를 실행하세요.
請輸入問題或重新錄音|Enter a question or record again|質問を入力または再録音してください|질문을 입력하거나 다시 녹음하세요
請允許麥克風存取。|Allow microphone access.|マイクを許可してください。|마이크를 허용하세요.
■ 送出語音|■ Send|■ 送信|■ 전송
正在聽，最長 30 秒…|Listening · 30 s max|録音中 · 最大30秒|듣는 중 · 최대 30초
`)
const effectNames=[
 ['Vintage AM','レトロ AM','빈티지 AM'],['Orbit','宇宙通信','우주 통신'],['Stadium','球場','경기장'],['FM radio','FMラジオ','FM 라디오'],['CRT TV','ブラウン管','브라운관'],['Original','原音','원음'],['Landline','電話','전화'],['Walkie-talkie','無線','무전기'],['Steel','鋼','강철'],['Robot bee','ロボット蜂','로봇 벌'],['Arcade','ゲーム','게임'],['Tape','テープ','테이프'],['Tunnel','トンネル','터널'],['Chorus','コーラス','코러스'],['Pulse','パルス','펄스']
]
const hints=[
 ['AM hiss and drift','AM の雑音と揺れ','AM 잡음과 흔들림'],['Metallic delay','金属的な遅延','금속성 지연'],['Stadium echoes','球場の反響','경기장 반향'],['Wide, warm and compressed','温かい広帯域','따뜻한 광대역'],['Boxy reverb and hum','箱鳴りとハム','잔향과 험'],['Unprocessed voice','無加工の音声','원본 음성'],['Narrow band','狭い帯域','좁은 대역'],['Radio chirp and noise','無線音と雑音','무전음 및 잡음'],['Deep metallic layer','低い金属音','낮은 금속음'],['42 Hz modulation','42 Hz 変調','42 Hz 변조'],['Low-resolution audio','低解像度音声','저해상도 음성'],['Soft highs and pitch drift','高音抑制と揺らぎ','부드러운 고음과 흔들림'],['Three fading echoes','三つの反響','세 번의 반향'],['Detuned layers','音程の重なり','겹친 음정'],['8 Hz tremolo','8 Hz トレモロ','8 Hz 트레몰로']
]
Object.values(modes).forEach(([name,hint],i)=>{
  words.set(name,[name,...effectNames[i]])
  words.set(hint,[hint,...hints[i]])
})
let locale=0
const known=new WeakMap()
const dynamic=/對白 [AB]|播放|暫停|檢視範圍|個片段|成品|秒處|秒|已儲存於此瀏覽器|個素材|已加入|軌尚無片段|下載語音模型|合成|環境|轉場|音量|靜音|段|盤/g
function tr(raw){
  if(!locale)return raw
  const key=raw.trim()
  if(words.has(key))return raw.replace(key,words.get(key)[locale])
  if(/^(播放 |[Ⅱ▶] |檢視範圍|已儲存於此瀏覽器|\d+ 個素材|已加入 [AB]|[AB] 軌尚無片段|下載語音模型|合成 \d|對白 [AB]|環境|轉場)/.test(key))
    return raw.replace(dynamic,v=>words.get(v)?.[locale]||v)
  return raw
}
function translate(node){
  if(!node||node.nodeType!==3)return
  const parent=node.parentElement
  if(!parent||parent.closest('script,textarea,#takeList,#assets,#tokens,#rules,#suggestion,#log p,.rail button:not([data-bed])'))return
  const saved=known.get(node)
  const raw=saved?.last===node.data?saved.raw:node.data
  const value=tr(raw)
  if(node.data!==value)node.data=value
  known.set(node,{raw,last:value})
}
function scan(node){
  if(node.nodeType===3)return translate(node)
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
  while(walker.nextNode())translate(walker.currentNode)
}
const attrs=Array.from(document.querySelectorAll('[placeholder],[aria-label]')).flatMap(e=>['placeholder','aria-label'].filter(k=>e.hasAttribute(k)).map(k=>[e,k,e.getAttribute(k)]))
function apply(code){
  locale=Math.max(0,locales.indexOf(code))
  ui.value=locales[locale]
  document.documentElement.lang=ui.value
  document.title=(dock.classList.contains('conversation')||!el('speech').hidden?'LABS':tr('DJ 混音台'))+' · Bumblebee Voice'
  scan(document.body)
  for(const [e,k,v] of attrs)e.setAttribute(k,tr(v))
  for(const sel of [el('preset'),el('speaker')])for(const opt of sel.options)
    if(stationsData.some(([id])=>id===opt.value))opt.text=roleName(opt.value)
  for(const opt of el('ambience').options)opt.text=tr(opt.dataset.source)
  for(const clip of document.querySelectorAll('.rail button[data-bed]'))clip.firstChild.data=tr(clip.dataset.bed)
  if(!dock.hidden)el('toolName').textContent=document.querySelector('#speech a[aria-current],#tracks a[aria-current],footer a[href="#labs"][aria-current]').textContent
}
for(const opt of el('ambience').options)opt.dataset.source=opt.text
let initial
try{initial=localStorage.getItem('bee-ui-lang')}catch{}
apply(initial)
ui.onchange=()=>{
  try{localStorage.setItem('bee-ui-lang',ui.value)}catch{}
  apply(ui.value)
}
new MutationObserver(changes=>{
  for(const change of changes){
    if(change.type==='characterData')translate(change.target)
    else for(const node of change.addedNodes)scan(node)
  }
}).observe(document.body,{childList:true,subtree:true,characterData:true})
})()
