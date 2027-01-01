# Bumblebee Voice 專案結構與發布

公開網址與本機啟動指令沿用舊版。網站程式集中在 web/，素材與錄音資料仍使用原本的瀏覽器儲存識別碼。

## 目標

重構前根目錄有 144 個追蹤檔案，其中 76 個 WAV、22 個測試、30 個前端 JS／CSS、2 個 Node 建置腳本。現在根目錄只留 README.md、.gitignore、.nojekyll、requirements.txt、studio.py 五個檔案。studio.py 作為薄入口，保留使用者現有的啟動指令。暫不引進打包框架。

## 目錄

```text
web/                        GitHub Pages 發布根與本機靜態根
  index.html                保留導向 fusion/ 的查詢參數與錨點
  studio.html               DJ 混音台與 #labs、#talk 舊書籤
  classic.html              舊版入口
  fusion/index.html         正式首頁
  preview/                  保留 gh-pages 試用版
  ui/                       bee-menu.js、bee-menu.css
  home/                     home.js、home.css、i18n.js、exports.js
  studio/
    mixer/                  tracks、platter、meters、transport31
    library/                library、studio、monitor
    shell/                  app、extras、studio-i18n、studio.css、layout31.css
  labs/chat/                talk.css 與由 live.js 分離的對話邏輯
  engine/
    radio/                  stations、roles、modes、bee、cinema、airwaves
    speech/                 speech、taiwan、intent、director、projection、performance
  assets/
    images/                 bee.png、角色 icons/
    dictionaries/           McBopomofo.txt、zhuyin.json
    audio/
      roles/{en,tw}/        依角色 ID 分語言，沿用現有 tw 代碼
      demos/                完整試聽、乾聲、片段與時間標記
      effects/              snap、sweep、drift、tuning
server/                     studio.py 的服務實作、language.py、本機 AI
scripts/                    建置、發布與路徑檢查，inputs/ 保留六個建置專用 WAV
tests/
  engine/                   三個 Node 測試
  browser/                  首頁、選單、錄音、轉盤、剪輯、對話
  integration/              Python 服務、真實模型與麥克風
docs/                       ROADMAP、STUDIO-PLAN、playback、架構與操作說明
```

## 六階段驗收清單

| 階段 | 工作 | 合併條件 |
|---|---|---|
| 1 | 固定現有行為。列出每個來源檔、目標位置、公開 URL、引用者與 SHA-256。盤點 gh-pages 專屬檔案，先保留 preview。 | 以 /bumblebee-voice/ 子路徑及本機服務各跑一次基準測試。確認舊下載網址、錨點與參數。 |
| 2 | 搬 tests、scripts、docs。建置腳本以 `__dirname` 定位，Python 以 `__file__` 定位，更新 README 與測試指令。 | 從根目錄及不同工作目錄執行。比對輸出格式、音長與時間標記。 |
| 3 | 先建立 web/ 並保留其內部舊結構。發布命令從 web/ 產生暫存目錄，把 .nojekyll 放到發布根。讓本機服務讀取同一目錄。 | 暫存站與當前 Pages 檔案清單比對，確認沒有漏掉試用頁、字典與示範音檔，沒有公開 Python、測試或本機模型。 |
| 4 | 先搬圖片和字典，再分批搬音訊。用一份對照表供建置與發布使用。對 README 既有 WAV 下載路徑產生相容副本，避免音訊請求收到 HTML。 | 比對每個搬移檔案的雜湊，逐一解碼兩種語言的角色音檔、八組試聽及獵頻片段。檢查 404、MIME 和 WAV 下載。 |
| 5 | 依首頁、共用元件、混音台、語音引擎分批搬 JS／CSS，先維持 script 順序。共用 AI API 與改寫保留在 shell，對話邏輯移至 labs/chat。 | 測試四語、320 至 1440 px、鍵盤與觸控、雙盤搓碟、錄製回放、重新載入、匯出、LABS 常用問答與中斷。 |
| 6 | 將 Python 實作搬至 server/，保留根目錄啟動器。以單一發布腳本取代人工逐檔同步 gh-pages。 | 驗證 /words、/suggest、Origin 限制及靜態檔白名單；實測本機模型、正式網址與回滾。 |

## 最容易漏掉的依賴

- HTML、fetch、AudioWorklet 與 CSS url() 使用不同解析基準。分別檢查首頁、工作室與舊版，避免從網域根目錄抓資源。
- build-demos.cjs 直接讀取原始 JS，產生的 demos.js 也包含路徑。生成檔和來源音檔要同步驗證。demo-src 中執行時仍會讀取的片段必須保留在 web 中。
- GitHub Pages 沒有本機 AI 服務。保持網頁常用問答可用，只有安裝本機服務後才測試模型回覆。
- 保留 IndexedDB 名稱、localStorage 鍵與 .bee 備份格式。用舊版建立錄音、標記與時間軸，再在同一來源載入新版，確認可重播。
- 每個 PR 分開提交純搬移和引用變更。每次發布前保存 main 與 gh-pages 版本，若驗收失敗，用上一版完整發布檔建立新部署提交，不強推分支。

## 維護與發布

- 在專案根目錄執行 `python3 studio.py`，或由其他位置指定入口的完整路徑。在 http://127.0.0.1:8000/ 試用。勿以整個 repo 為靜態根。
- 新增網頁檔案時，在 `scripts/paths.json` 加入舊路徑對新路徑的映射。新檔沒有舊網址時，兩邊填相同值。所有路徑均相對於 web/。編輯時只改正式檔，舊網址由發布工具產生。
- `node scripts/build-demo.cjs` 與 `node scripts/build-demos.cjs` 可重建音訊。指定 BEE_OUTPUT_DIR 可將結果寫到獨立目錄。
- 先執行 `python3 scripts/publish.py --stage /tmp/bee-site`，輸出路徑須為空目錄。執行 `python3 scripts/verify.py /tmp/bee-site --previous /tmp/bee-old` 比對舊版。舊版可用 `mkdir /tmp/bee-old && git archive origin/gh-pages | tar xf - -C /tmp/bee-old` 取得。若有刻意更新素材，另行核對變更後再省略 --previous。
- 執行 `python3 tests/integration/test_upgrade.py /tmp/bee-old` 模擬同來源升級。此測試使用獨立 Chromium 設定檔。執行 `python3 tests/integration/test_server.py` 驗證服務。設定 BEE_TEST_MODELS=1 可一併測試真實模型。
- main 合併後，在乾淨的最新版本執行 `python3 scripts/publish.py --publish`。發布工具在暫存工作樹套用靜態檔，若發現未列入對照表的舊檔會停止。GitHub Pages 仍從 gh-pages 根目錄部署。等待建置成功後，在正式站重新測試。
- 回滾時，在最新 gh-pages 的獨立工作樹對該次部署提交執行 git revert，確認 diff 後以正常 push 發布，並將修正同步回 main。
- 暫存站與正式站都可用 `python3 tests/browser/test_release.py https://jaylooloomi.github.io/bumblebee-voice/` 驗證。測試會用獨立的瀏覽器操作八組試聽、LABS 對話入口與 DJ 示範。
