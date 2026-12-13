# Krate Studio

Krate Studio 是主站、KOI Maker、三款遊戲與線上鋼琴的共同專案。[開啟正式站](https://kratestudio.vercel.app/)

## 在 Windows 上跑起來

安裝 Git 和 Node.js **24.x**，在 PowerShell 執行以下指令。使用 `npm.cmd` 可直接執行 npm。macOS 或 Linux 請用 `npm` 取代 `npm.cmd`。

```powershell
git clone https://github.com/seasoningpaper/kratestudio.git
cd kratestudio
npm.cmd install
npm.cmd run dev
```

開啟 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。`npm run dev` 會先建置再開啟預覽。修改後按 `Ctrl+C` 停止，再執行一次即可看到更新。使用既有鎖定版本重裝時，可執行 `npm.cmd ci`。

## 改哪裡

| 想改的內容 | 入口 |
| --- | --- |
| 首頁橫幅、文案、版面與共用導航 | [`apps/portal/pages.json`](apps/portal/pages.json) 的 `/` 項目。主站圖片放在 [`apps/portal/images/`](apps/portal/images/)，首頁進場動畫在 [`home-intro.js`](apps/portal/home-intro.js)。 |
| 首頁即時新聞 | [`news.js`](apps/portal/news.js) 控制前端顯示，[`news-server.mjs`](apps/portal/news-server.mjs) 處理新聞來源與資料。 |
| KOI Maker | [`apps/maker/runtime/`](apps/maker/runtime/) 是現行公開的 0.40.12_r4。開發中的編輯器在 `apps/maker/editor/` 與 `apps/maker/src/`，文件產生器的資料在 `apps/maker/data/`。用 `npm.cmd run build:editor-r4` 建置獨立編輯器到 `dist-editor/`。 |
| 晴花鎮、角色碰碰樂、戀愛遊戲 | 各自位於 [`games/window-room/`](games/window-room/)、[`games/merge/`](games/merge/) 和 [`games/star-letter/`](games/star-letter/)。從各遊戲的 `index.html` 和 `game.mjs` 找入口。新增素材放在對應遊戲目錄，並更新該遊戲的載入路徑。戀愛遊戲的本機素材在 `games/star-letter/media/`，修改現有素材時也要更新相鄰的 `media-manifest.json`。 |
| 鋼琴、MIDI 與音色 | [`tools/piano/`](tools/piano/) 放播放與操作程式，[`public/audio/`](public/audio/) 放 Piano 和 GM 音色與清單。 |
| API 路由 | [`api/router.js`](api/router.js) 負責分流，新聞、氣象和聊天的處理程式放在 `apps/portal/`。 |
| 建置、舊網址與資產相容性 | [`scripts/build-vercel.mjs`](scripts/build-vercel.mjs) 產生靜態檔案。[`vercel.json`](vercel.json) 的相容規則由 [`scripts/vercel-routes.mjs`](scripts/vercel-routes.mjs) 與 [`vercel/`](vercel/) 的資料產生。調整路由時請一起更新規則來源與成品，並驗證舊網址。 |

## 本機驗證

在專案根目錄執行。Chromium 每台電腦首次執行瀏覽器驗證前安裝一次。

```powershell
npm.cmd test
npm.cmd run check:assets
npx.cmd playwright install chromium
node scripts/verify-site.mjs
```

`npm test` 會先建置網站與編輯器並執行自動測試。`check:assets` 與 `verify-site.mjs` 使用先前產生的 `dist/`。只想跑瀏覽器驗證時，先執行 `npm.cmd run build`。驗證程式會自行啟動本機服務與 Chromium，檢查頁面、API、遊戲素材和舊網址。外部氣象與地理定位等服務在本機驗證使用固定測試資料。

## 發布到 Vercel

Vercel 的 `kratestudio` 專案已連到 GitHub 的 `seasoningpaper/kratestudio`。將變更推到其他分支可檢查 Preview。推送或合併至 `main` 後，Vercel 會執行 `npm run build:vercel`，建置成功後發布到 [kratestudio.vercel.app](https://kratestudio.vercel.app/)。發布後可在 Vercel 的 Deployments 核對提交與狀態。

`dist/` 和 `dist-editor/` 都由建置產生。請在原始碼目錄修改內容。
