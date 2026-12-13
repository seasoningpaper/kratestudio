# Krate Studio

正式站位於 [kratestudio.vercel.app](https://kratestudio.vercel.app/)。本專案使用 Node.js 24，網站由靜態檔案及一個 Vercel Function 組成。

| 目錄 | 維護內容 |
| --- | --- |
| `apps/portal/` | 主站頁面、共用版面與各工具的前端模組 |
| `apps/maker/` | 公開 Maker 0.40.12_r4 執行檔、後續編輯器原始碼、品牌素材、文件資料 |
| `games/` | 晴花鎮、角色碰碰樂、《你是不是偷偷喜歡我呀？》及各自素材 |
| `tools/piano/` | 鋼琴與 MIDI 播放器 |
| `public/audio/` | Piano 與 GM 音色庫 |
| `api/` | 時鐘、新聞、氣象、即時資訊與公開搜尋 |
| `scripts/`、`vercel/` | 建置、驗收、Rev 304／305 網址清單與相容規則 |

## 開發與驗收

```sh
npm ci
npm run dev
```

在 [127.0.0.1:4173](http://127.0.0.1:4173/) 開啟本機網站。修改後重新啟動即重新建置。

```sh
npm test
npm run check:assets
npx playwright install chromium
npm run verify:site
```

`verify:site` 會啟動本機服務及 Chromium，實測頁面與操作，逐一驗證舊網址的內容。用 `CHROMIUM_PATH` 指定現有 Chromium，或以 `KRATE_TRACE` 指定輸出請求與靜態引用記錄的路徑。外部地理定位與氣象等服務在本機測試使用固定回應。可用 `npm run verify:site -- https://網址` 測試可直接連線的部署。

## 部署

Vercel 專案使用根目錄的 `vercel.json`，執行 `npm run build:vercel` 並發布 `dist/`。它保留 Maker 舊路徑、MP3 音色網址和靜態資產別名。網站與外部服務使用的 API 應先在 Preview 驗收再部署正式版。

公開 Maker 的執行檔位於 `apps/maker/runtime/`。若要建置供桌面版使用的獨立編輯器，執行 `npm run build:editor-r4`，輸出在 `dist-editor/`。桌面相關指令見 [desktop/README.md](desktop/README.md)。原 Rev 305 開發資料存於本機的 `backup/rev305-vercel-verified` 備份分支。
