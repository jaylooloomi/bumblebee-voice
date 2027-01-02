<h1 align="center">Bumblebee Voice 🐝</h1>

<p align="center"><strong>在人人都能複製聲音的時代，打造只屬於你的賽博聲音。</strong></p>

<p align="center">
  讓映像管電視、對講機與 FM 收音機接力說完一句話。把錄音切成片段、標上文字，就能重新拼句、切換音色、混音並匯出 WAV。
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license MIT"></a>
  <img src="https://img.shields.io/badge/platform-Web%20%7C%20Windows%20%7C%20macOS%20%7C%20Linux-lightgrey" alt="platform Web | Windows | macOS | Linux">
  <img src="https://img.shields.io/badge/Python-3.12-3776AB" alt="Python 3.12">
  <img src="https://img.shields.io/badge/Node-22-339933" alt="Node 22">
  <a href="README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="English"></a>
</p>

<p align="center"><a href="https://jaylooloomi.github.io/bumblebee-voice/fusion/"><img src="docs/images/landing-zh-TW.jpg" alt="Bumblebee Voice 首頁，左側是台詞輸入框，右側是機械大黃蜂，下方為 FM 調頻刻度" width="100%"></a></p>

**[首頁試聽 30 種人聲](https://jaylooloomi.github.io/bumblebee-voice/)** · [LABS 實驗室](https://jaylooloomi.github.io/bumblebee-voice/studio.html#labs) · [DJ 混音台](https://jaylooloomi.github.io/bumblebee-voice/studio.html) · [下載示範 WAV](https://jaylooloomi.github.io/bumblebee-voice/demo.wav) · [本機安裝](#開始使用)

播放中再按黃色主鍵可以暫停，下一次從原處繼續。要換一組聲音請按「重抽」。英文模型載入中按停止可先退出等待，背景下載可能繼續。[播放與選角改版、測試方式及前後截圖](docs/playback/README.md)

## 逐段試聽與換角

1. 首頁播放一段台詞，展開播放器下的「逐段試聽與換角」。點角色頭像或文字，只聽這一句。
2. 點鎖頭保留喜歡的配音。點某句右側的交叉箭頭，只換那一句；有鎖定時按「重抽」只換未鎖定的句子。全部鎖定時先解鎖一段。
3. 用主鍵重播成品，按「下載」取得最新 WAV。鎖定保留原始人聲，重新混音會依新句長度調整切點和轉場。

預錄範例每句有兩種錄音可切換，局部換角不下載模型。自訂台詞從所選角色中換人，未指定時使用該語言前十名。只選一人時無法換角。更換配音語言、模式或合成新台詞會開始新的編輯，切換介面語言保留鎖定。編輯狀態僅保留在當前頁面，請在離開前下載。

使用支援 HTTP Range 的本機伺服器，執行 `python3 tests/browser/test_segments.py http://127.0.0.1:8944/` 測試中英範例與下載，`python3 tests/browser/test_custom_segments.py http://127.0.0.1:8944/` 測試模擬模型的推理次數、原聲保留及失敗回復。

### 編輯時間與匯出

- 點每句下方的時間標記展開「編輯」，可指定角色、循環試聽、調整音量（50–150%）或在下次切台前多留 250、500、1000 毫秒。最後一句沒有句後停頓。調整時間或音量不重新合成人聲。
- 鎖頭會保護該句，請先解鎖再調整。復原、重做與重設會切換整份混音，鎖頭維持在同一列。重設回本輪初版後仍可復原。頁面保留初版及至多十筆編輯，重新合成整份台詞時重開紀錄。
- 單句 WAV 擷取成品中從這句起點到下一句起點的聲音，包含停頓及轉場。SRT 使用相同切點，涵蓋整份成品。修改時間後請重新匯出字幕。
- [手機編輯介面](docs/playback/segment-edit.png) · [English](docs/playback/en.md) · [日本語](docs/playback/ja.md) · [한국어](docs/playback/ko.md)

用支援 HTTP Range 的靜態伺服器執行 `python3 tests/browser/test_edit.py http://127.0.0.1:8944/`，驗證逐句編輯、四語版面、音訊樣本與字幕時間。

## 自訂台詞的喊聲

在首頁改寫台詞，或在 DJ 混音台上方輸入台詞。可以用「小心後面！」「台灣加油！」「全員撤退！」或 “Watch out!”, “We did it!”, “Move out!” 試聽。以標點分隔情緒不同的短句。工作室選單人朗讀可用同一個角色比較語氣。

瀏覽器會依中英文短句規則辨識警告、歡呼及命令，調整語速、音高曲線、諧波和重音，並沿用台灣華語模型與注音詞典。辨識到的喊聲可用驚嘆號加強。未命中的句子、一般問句和日常對話保留原本的朗讀處理。規則無法涵蓋所有用語或反諷。指定球場主播以獨立的「出發！」收尾時，電影、復古、瘋狂和單人模式優先使用特製喊聲。

## 獵頻引擎 · Radio Hunting

電影切台、瘋狂搜台、復古電波和機械覺醒會在較長的轉場短暫收到其他電台。插播約 170–400 毫秒，避開前後角色，最遲在下句前 75 毫秒切斷。單句沒有插播。預錄的八組試聽有固定切點，重播不變；新合成會重新選台。插播屬於轉場音效，不占用字幕或可編輯台詞。

- 內建五種原創廣播短句，由現有 Kokoro 英語和 Bopomo 台灣華語模型合成，沿用下方模型授權與非商用限制。音訊隨程式提供，不會連線收聽電台。
- 天氣「今天台北多雲」／Cloudy skies today、警用「各單位請注意」／All units respond、購物「限時特價」／Only today、電台「歡迎收聽」／Welcome back、交通「下一站，台北」／Next stop, downtown。
- `airwaves.js` 是各段開頭約一秒的 12 kHz 單聲道有符號 8-bit PCM。用 Node 22 執行 `node scripts/build-demos.cjs` 重建八組試聽，再執行 `node tests/engine/test-hunting.cjs` 驗證避開相鄰角色、插播間隔和字幕切點。

## 四種演出模式

[首頁](https://jaylooloomi.github.io/bumblebee-voice/fusion/) 預設電影切台。保留預設台詞可立即試聽預錄版，修改台詞或按重抽會在瀏覽器合成。工作室配音也支援四種演出。

| 模式 | 聽感 | 英文 | 台灣華語 |
|---|---|---|---|
| 電影切台 | 手轉調頻與錯台人聲 | [播放](web/assets/audio/demos/v2-en-cinematic.wav) | [播放](web/assets/audio/demos/v2-tw-cinematic.wav) |
| 瘋狂搜台 | 快速跳台、碎片與顫音 | [播放](web/assets/audio/demos/v2-en-chaos.wav) | [播放](web/assets/audio/demos/v2-tw-chaos.wav) |
| 復古電波 | 窄頻、底噪與轉速漂移 | [播放](web/assets/audio/demos/v2-en-vintage.wav) | [播放](web/assets/audio/demos/v2-tw-vintage.wav) |
| 機械覺醒 | 逐步轉為金屬共鳴的機械人聲 | [播放](web/assets/audio/demos/v2-en-core.wav) | [播放](web/assets/audio/demos/v2-tw-core.wav) |

自訂合成預設從各語言辨識度前十名挑選，也可自選角色。瀏覽器用英文單字和中文相鄰字詞判斷緊急、軍事、喜劇、溫柔、英雄或中性語氣，搭配 60 段樣本的音高及頻譜決定角色順序。這個輕量分類器可能誤判反諷。五種轉場包含跳台、掃頻、搜台、電子滑音和斷訊。指針跟隨模擬頻率，音量條讀取實際音訊的五段頻帶。

執行 `node scripts/build-demos.cjs` 可重建八段試聽與切台時間。新增的 `web/assets/audio/demos/demo-src/` 是以本文所列 Bopomo 模型合成並調整語速、音高的華語素材，同樣採 CC BY-NC-SA 4.0。

[雙轉盤混音台](https://jaylooloomi.github.io/bumblebee-voice/studio.html#tracks) 預設開啟混音台，在「素材庫」按「雙台示範」即可試聽。從上方工具列打開配音、素材、錄音剪輯、音效拼句、改寫或對話，按 Esc 收起面板。合成後可直接送到 A 或 B 盤。A、B 各有獨立播放鍵。按住盤面拖動即可正反搓碟，放開後恢復原來的播放狀態。C1–C4 跳到該軌前四個片段。按「四軌從頭播放」重新同步。各軌 EQ、音量、靜音及 A/B 交叉淡化會即時生效。按「現場錄製」即可錄下四軌輸出，包括搓碟、EQ、靜音、交叉淡化及停頓。停止後可切換 TAKE、重播並下載現場 WAV（44.1 kHz、16 位元、單聲道）。停止後自動儲存在同一瀏覽器的 IndexedDB，可重新命名、刪除或送回 A、B 盤。刪除原錄音會保留已送盤的素材。清除網站資料或離開無痕模式可能失去錄音，重要版本請下載備份。環境軌提供窗邊雨聲、車內引擎及電台底噪，每段 6 秒，可試聽後加入。「下載時間軸 WAV」則套用目前參數到整條時間軸。請使用支援 AudioWorklet 的瀏覽器，透過 HTTPS 或 localhost 開啟。EQ 和交叉淡化重整後復原。

## 先選使用方式

| 功能 | GitHub Pages 網頁版 | 本機 Python 版 |
|---|---|---|
| 30 種中英文朗讀設定、六種切台風格 | 可用 | 可用 |
| 首頁示範、錄音、15 種音色、波形剪輯 | 可用 | 可用 |
| 手動標記、同步歌詞拼句、四軌混音、WAV 匯出 | 可用 | 可用 |
| 文字輸入觸發常用問答 | 可用 | 可用 |
| Whisper 辨識、語音提問 | 需本機版 | 可用 |
| AI 改寫、模型挑選回覆 | 需本機版 | 可用 |

## [輸入繁中或英文，讓角色朗讀](https://jaylooloomi.github.io/bumblebee-voice/studio.html#speech)

1. 選角色與「單人朗讀」或切台風格。經典切台、戰鬥、情感、搞笑和鋼芯覺醒各有固定輪播順序，所選角色先開口。[跨時空切台](https://jaylooloomi.github.io/bumblebee-voice/studio.html?voice=tw-encore#speech) 固定由 AM 播報員、太空女領航員、球場主播接力。
2. 語言預設自動偵測。輸入「大家好，我是大黃蜂。我們一起出發吧！」或 `Stay close. I can hear you. Let’s go!`。每次最多 240 字元、12 段。中文標點或換行可以分段，英文標點後請加空白。切台模式遇到單句會依字數拆為最多三段。
3. 按「合成語音」，完成後可播放、下載 WAV 或整段加入素材庫，繼續剪輯與混音。取消時仍需等當前下載或推論結束。

英文首次合成從 jsDelivr 和 Hugging Face 下載約 110 MB 的程式與語音模型，需支援 WebAssembly，建議使用近期桌面 Chromium。文字與音訊在瀏覽器處理。使用 [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) 的 28 個英語聲線搭配語速、音高與頻道效果，形成 30 個角色設定。合成聲音與預錄示範不同。測試可在啟動本機服務後執行 `python tests/integration/test_speech.py`，需要網路。

### 台灣華語

直接點首頁角色即可試聽中文成品，無須下載模型。工作室初次合成中文會從 Hugging Face 和 jsDelivr 下載約 75 MB，使用 ONNX Runtime Web 在瀏覽器內推論。台詞請用繁體中文，數字逐位念，中英請分開合成。多音字、人名和地名仍可能誤讀。測試指令為 `python tests/integration/test_speech.py --tw`。

- 使用 [evan1liu 的 Bopomo Taiwanese VITS](https://huggingface.co/evan1liu/bopomo-taiwanese-vits-onnx/tree/197e66a1a4b512e955850b99c17cc6f57a56527d)，模型採 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，限非商用。模型權重未修改，按需載入。首頁 `tw-*.wav` 使用本模型合成後調整節奏、音高、等化與頻道效果，這批試聽檔亦以 CC BY-NC-SA 4.0 提供。
- 30 個角色共享明朗女聲、沉穩男聲、自然女聲三個基礎聲線。角色效果會改變聽感，部分仍可聽出同一人。六種切台風格沿用英文版的輪播順序。
- 繁體中文注音詞典整理自 [小麥注音](https://github.com/openvanilla/McBopomofo/tree/master/Source/Data) 的 BPMFBase、BPMFMappings 和 heterophony1，詳見 [MIT 授權](web/assets/dictionaries/McBopomofo.txt)。

## 免錄音試用

首頁展開的 30 位角色排名可逐一試聽，切換朗讀語言也會切換樣本。工作室可將合成結果送回 A／B 盤。

| 分類 | 角色 |
| --- | --- |
| 原始六台 | 新聞女主播、巡邏警員、FM 男 DJ、AM 播報員、太空女領航員、球場主播 |
| 廣播電視 | 購物台主持人、天氣預報員、深夜女主播、紀錄片旁白、預告片旁白、復古廣告 |
| 無線通訊 | 戰機飛行員、軍方指揮官、消防救難員、機場塔台、計程車司機、潛艇通訊員 |
| 戲劇角色 | 西部牛仔、黑幫老大、英倫淑女、驚恐路人、熱血英雄、怪博士 |
| 娛樂生活 | 卡通角色、搖滾歌手、饒舌歌手、超市廣播、地鐵廣播、車載 AI |

另有三種示範可直接比較。

- [城市切台](web/assets/audio/demos/demo.wav)　電視新聞女主播說「I wish」，巡警透過對講機接「to stay」，最後由 FM 男 DJ 說完「with the boy」。
- [中文跨時空切台](web/assets/audio/demos/tw-encore.wav) · [英文版](web/assets/audio/demos/encore.wav)　復古 AM 播報員、太空女領航員、球場主播依序接話。
- [鋼芯真聲](web/assets/audio/demos/steel.wav)　用同一位 [男 DJ](web/assets/audio/roles/en/fm.wav) 的乾聲疊加降調約三個半音的副聲、雙頻金屬振動與短反射。沒有取用電影音軌。工作室選「固定音色」和「鋼芯真聲」即可用自己的錄音調整強度。

兩組切台使用不同配音素材。套用音效會保留你原本的聲線。網頁渲染和耳機監聽共用 JavaScript DSP。

[用內建配音試剪](https://jaylooloomi.github.io/bumblebee-voice/studio.html#sample) → 按「載入示範並拼句」，取得三段英文原音和已設定的輪播。它會替換目前輸入的台詞與頻道設定，既有素材仍在。可逐段改音色或加入混音台。重複載入相同示範不會增加素材筆數。

## 做出第一段對白

1. 在首頁選擇演出模式後按播放，再從右上角進入 DJ 混音台。
2. 開啟「錄音剪輯」，選「追加錄音」說出「你好，收到」，停止後選取「你好」的波形，輸入相同文字並按「加入拼句庫」。再標記「收到」。
3. 按「用片段拼句」，輸入「收到，你好」。選「FM → 電視」及「每個片段切台」，按「搜尋並合成」後試聽並下載。
4. 想讓電台回答？在「常用問答設定」輸入 `聽得到嗎=收到`，再於提問欄輸入「聽得到嗎」並送出。

**遇到缺詞時**，按「補錄」並說出提示文字，再按停止。系統依提示自動標記，回到原台詞重新搜尋。錄音最長 30 秒，不會自動核對發音，請試聽確認。取消會捨棄這次錄音。網頁版和本機版各自儲存資料，切換前可用 .bee 備份搬移素材。

## 工作室功能

<p align="center"><a href="https://jaylooloomi.github.io/bumblebee-voice/studio.html"><img src="docs/images/mixer-zh-TW.jpg" alt="DJ 混音台載入雙台示範，時間軸顯示 A 盤、B 盤、轉場與窗邊雨聲的波形" width="100%"></a></p>

首頁在 `/`，工作室在 `/studio.html`。本機 AI 需要下方 Python 服務，首次使用從 Hugging Face 下載 Qwen2.5-1.5B-Instruct GGUF Q4_K_M（約 1.1 GB），另有 Whisper 語音模型。可用 BEE_GGUF 指向相容的本機對話 GGUF。模型推論在 CPU 執行，依硬體可能等候數秒。建議 Python 3.12 和近期 Chromium。若平台沒有 llama-cpp-python 預編譯套件，安裝時需 CMake 與 C++ 編譯器。

### AI 語意改寫

在「AI 改寫」提供一句台詞，或沿用拼句輸入框。模型參考前 80 個不重複片段文字（總長截取 500 字）。檢查候選、缺詞及原意，確認後按「採用並搜尋」。模型可能保留原句、變更意思或混用簡繁，問句、數字與否定詞提醒僅為輔助。

### 四軌混音

1. 選一段波形或先合成台詞。在「時間軸」的「＋ 片段」選對白 A、對白 B、轉場或環境，按加入。拼句拆成獨立片段，保留頻道和切台間隔，切台雜訊需自行放到轉場軌。
2. 拖動色塊調整位置，或點選後修改時間軸位置及來源起訖秒數，按更新。不同軌可重疊，個別調整音量、靜音。復原保留最近 30 次片段操作。
3. 波形可單獨放大至 8 倍，不影響音量。從波形旁的「選區加入音軌」可直接送至目前目標軌。檢視範圍包含編輯留白，成品時長只計算未靜音且音量大於零的軌道。播放時紅色游標標示位置，點軌道空白處可跳轉。按混音試聽並下載 44.1 kHz 單聲道 WAV。時間軸最長 10 分鐘，效果尾音在片段結尾裁切。時間軸和音量存在同一瀏覽器，未納入 .bee 備份。移除來源後需要重新載入同一檔案才能渲染。

### [LABS 實驗室 · 大黃蜂對話（Beta）](https://jaylooloomi.github.io/bumblebee-voice/studio.html#labs)

先錄製幾個回答，在波形下方標字並加入拼句庫。到「LABS」按「進入實驗」，輸入問題或按「開始說話」再按一次送出，單回合錄音上限 30 秒。對話錄音不會加入素材庫。常用問答每行填寫一組，例如 `聽得到嗎=收到`，右側要有相符素材。匹配後直接播放，無需文字模型。

其他問題交由本機 AI 回答。有素材時模型從文字庫挑選最多三個短語，也可放棄回答。素材不足只顯示文字或缺詞提示。可按「打斷」或開始下一句，已送出的本機推論仍可能在背景結束，過期結果不會播放。這是按鍵式輪流對話，沒有持續監聽或同步口譯。常用問答存在瀏覽器。對話歷史最多儲存最近 20 則回答及可播放的混音，重整後仍可重播。打斷不會清除紀錄。移除原始素材不會刪除已存的回覆音訊，請使用「清除對話歷史」獨立刪除。歷史不含在 .bee 備份。首次模型下載需要網路，提問與音訊僅送往本機服務。

## 素材庫與跨頻道拼句

1. 錄音、單檔或多組同名 LRC 依次加入。相同音檔內容去重，重跑辨識會替換該檔上一次 AI 結果，保留手動標記。選上方素材切換波形。移除會刪除整份音檔與標記。
2. 點「用片段拼句」，輸入台詞，選固定音色、FM 與電視輪播，或電視、對講機、FM 三頻輪播。選輪播時自然銜接改成每片段換台。跨來源一定分段。「切台音效」獨立控制段間雜訊。
3. 搜尋後可比較最多三組完整候選，逐段下拉選單可指定不同音色並立即重算。重新搜尋會清除臨時覆寫。選定內容請下載 WAV。
4. 使用同一瀏覽器、網址和連接埠重開。單聲道素材及標記寫入 IndexedDB，台詞、全域音色和頻道設定使用 localStorage。清除網站資料、無痕模式結束或空間不足可能遺失資料。共用電腦請注意錄音隱私。
5. 定期下載 .bee 備份，包含解碼後音訊、標記及全域設定，不含原始立體聲、選區、候選序號和逐段暫時覆寫。還原會略過已存在的音檔並套用備份設定。請保留原始音檔。開啟時整庫載入記憶體，建議先用小型素材庫。

[詳細開發計畫與後續目標](docs/STUDIO-PLAN.md)

## 聲音工作台

- **單檔剪輯與 AI 辨識**　先切換工作模式，再選取一段錄音，不用 LRC。選音色、調整效果強度後按「套用效果」，即可播放與下載。切換模式保留素材。
- **歌詞拼句**　合成時可套用相同的音色，片段間切台聲可獨立開關。
- **十五種模式**　鋼芯真聲、復古 AM、太空通訊、球場廣播、FM 收音機、映像管電視、原音、老電話、對講機、機械蜂、像素遊戲、舊磁帶、地下隧道、雙人合聲、脈衝訊號。原音仍會經單聲道混合、峰值調整與淡化。效果強度控制原音和處理訊號的混合比例。改動後請重新合成。

完整功能優先順序、驗收目標與下一批 24 種預設見 [產品藍圖](docs/ROADMAP.md)。

## 開始使用

使用 Python 3.12，在專案目錄執行

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python studio.py
```

Windows PowerShell 可用 `.venv\Scripts\Activate.ps1` 啟用。以 Chrome 開啟 http://127.0.0.1:8000 。一般靜態伺服器沒有辨識或文字模型 API。

### 錄音、剪輯和電台拼句

1. 戴耳機再開監聽，切換音色即可聽見效果。錄音保留乾聲。停止會追加錄音，監聽需另外關閉。已有音訊可選「單檔剪輯與 AI 辨識」載入。
2. 拖曳波形或輸入秒數，調整縮放、循環試聽、復原選區或匯出。可直接標記文字加入拼句庫。
3. 選語言後按 AI 逐詞辨識。首次執行會從 Hugging Face 下載多語 Whisper tiny，後續可使用快取。可設定環境變數 BEE_MODEL 為 small 提升精度。限單檔 10 分鐘，模型估計詞界，中文可能一次包含多字，歌唱和混語需人工校對。不自動翻譯。
4. 點辨識詞調整切點，再加入拼句庫。輸入台詞，選 FM 或映像管電視，搭配每兩段切台。切台頻率依搜尋片段數計算。自然銜接會合併連續片段。
5. 英文參考句「I wish to stay with the boy.」出自 [Transformers (2007) 台詞資料](https://en.wikiquote.org/wiki/Transformers_(film))。可自行錄製測試，專案不附電影音軌。

### 多檔同步歌詞

1. 一次選取自己提供且有權剪輯的音檔與同名 UTF-8 同步歌詞，例如 a.wav、a.lrc、b.wav、b.lrc。建議先用少量短音檔。
2. 以下範例假設 a.wav 的前半秒是「你好」，b.wav 的前半秒是「世界」。請依實際人聲調整時間。

a.lrc（整行）
```
[00:00.00]你好
[00:00.50]
```

b.lrc（逐字）
```
[00:00.00]<00:00.00>世<00:00.25>界<00:00.50>
```

3. 輸入「世界，你好」，點搜尋並合成。核對來源與秒數，播放並下載 WAV。取消切台音效後重新合成可直接銜接。

## 原理與限制

- 以時間標籤建立片段，下一個標籤決定結尾。最後一句請用空白時間標籤收尾，否則會包含尾奏。一般 LRC 無法可靠切出行內個別字。
- 以文字動態規劃優先減少缺字，再計算剪接成本，偏好連續片段、同來源及高辨識信心，檢查基本拉丁字母詞界。一般搜尋不會自動改寫或翻譯台詞。本機改寫需另行確認。缺字時停止輸出。
- 合併同來源連續區間，混成單聲道，限制峰值增益，兩端各淡化最多 10 ms，選配 415 或 495 ms 手轉掃頻（前後各覆蓋 105 ms 人聲）。輸出 44.1 kHz / PCM 16-bit，素材總長上限 10 分鐘。
- 可搜尋匯入歌詞、辨識結果與手動標記，未提供線上抓歌。曲庫全部解碼會消耗記憶體。

## 測試

Linux 環境安裝 Chromium（/usr/bin/chromium）與 Python playwright 後執行 `python3 tests/browser/test.py`。測試使用暫存純音檔，檢查跨檔剪輯、相鄰區間合併、WAV 長度、順序、缺字與非貪婪搜尋。

主測試亦驗證備份還原、四軌剪輯、回覆中斷、首頁導航及模擬模型回應。使用真實模型時，另外啟動 studio.py 後執行 `python3 tests/integration/test_live.py /path/to/speech.wav "Exact English transcript"`。請用自備的 1 至 25 秒清晰英文 PCM WAV，測試會透過 Chromium 模擬麥克風並比對逐字稿。

在本機服務啟動後執行 `python3 tests/browser/test_experience.py`，測試首頁頻道試聽、示範匯入、模擬麥克風補錄、混音游標及歷史重播。若調整音效，在專案目錄以 `node scripts/build-demo.cjs` 從六個 voice-*.wav 乾聲檔與 stations.js 切點重建原始六台與三種示範。新增的 24 段 WAV 是獨立成品。

## 開發文件

- [專案目錄結構、測試與發布](docs/repository-layout.md)

## 授權

[MIT](LICENSE)：可自由使用、修改、商用，只要附上作者與來源連結即可。

MIT 只適用本專案自有程式碼，第三方內容維持原授權：

- Bopomo 台灣華語模型及以它合成的華語試聽音檔：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，不可商用。
- [小麥注音](https://github.com/openvanilla/McBopomofo/tree/master/Source/Data) 詞典：[MIT](web/assets/dictionaries/McBopomofo.txt)。
