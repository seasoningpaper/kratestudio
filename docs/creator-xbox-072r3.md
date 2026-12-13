# 創作者桌面 0.7.2_r3

恢復 0.7.2（4724ad2）原有的大型主區、右側三個入口及下方釘選排列。移除 r2 新增的最近使用橫列、三排 Home 結構、額外進場轉場程式及其 CSS。保留原有搜尋、收藏排序/編輯、設定、記事本、Guide、鍵盤及控制器功能。只新增指定釘選、即時氣象，以及本次實測發現的焦點與小手機排版修正。

## 網路文件與程式

- [Xbox Wire：2017-03-29 Home 與 Guide](https://news.xbox.com/en-us/2017/03/29/xbox-one-update-available-today-brings-beam/)
- [Microsoft Learn：Gamepad and remote control interactions](https://learn.microsoft.com/en-us/windows/uwp/ui-input/gamepad-and-remote-interactions)：方向導覽、焦點、輸入種類及對話框中的操作範圍。
- [Microsoft TVHelpers 原始碼](https://github.com/microsoft/TVHelpers/blob/master/tvjs/src/DirectionalNavigation/directionalnavigation-1.0.0.0.js)：實際以 Git 取得並閱讀 focusRoot、activeElement、方向鍵、可聚焦元素及矩形評分的實作。
- [TVHelpers ModalDialog 範例](https://github.com/microsoft/TVHelpers/blob/master/tvjs/examples/DirectionalNavigation/ModalDialog/ModalDialog.html)：核對開啟時保存焦點、將導覽限定於視窗、關閉時還原。未將這份舊 UWP library 加入網站，也未聲稱取得 Xbox 系統內部原始碼。

新版不再一進頁面就程式 focus 主按鈕。鍵盤事件改由文件接收，解決剛進頁面 body 焦點接不到第一個方向鍵的問題。鍵盤或控制器啟用焦點樣式，滑鼠/觸控移除該樣式；視窗仍保存並還原操作焦點。

## 官方素材來源

五個網站均實際讀取官網 HTML，從該頁抽取圖示或縮圖，下載到本機網站素材，不再使用自行打字的品牌替代圖。

| 項目 | 官網來源與素材 | 底色 |
| --- | --- | --- |
| YouTube | https://www.youtube.com/ 的 yt-ringo2-svg 第一組播放標記路徑 | 黑色 |
| Steam | https://store.fastly.steamstatic.com/public/shared/images/header/logo_steam.svg?t=962016 | 原深藍 |
| Netflix | https://www.netflix.com/ 的 BrandNetflixLogotype SVG | 原黑色 |
| Canva | https://static.canva.com/domain-assets/canva/static/images/android-192x192-2.png，首頁宣告的 192px app icon | 藍紫色 |
| 銘傳學生資訊 | https://www.mcu.edu.tw/student/new-query/images/main_pic.jpg，指定頁面的正式橫幅縮圖 | 原藍色 |

釘選網址順序為 YouTube、Steam、Netflix、Canva、https://www.mcu.edu.tw/student/new-query/default.asp、即時氣象。外站在新分頁開啟，不塞進不支援嵌入的 iframe。官方素材來源不代表本站取得第三方服務功能或登入權限。

即時氣象沿用 r2 的 IP 自動定位、GPS 按鈕、CWA 有效觀測及 Open-Meteo 備援；未修改共用氣象頁。座標不寫入瀏覽器持久儲存。創作者自有程式和 UI 不含 U+30FB 分隔字元。

## 瀏覽器預覽

以下是實際建立對應大小 iframe，讀取 DOM 邊界並檢視畫面的結果，不是只測 CSS breakpoint。scrollWidth 因既有 stable scrollbar gutter 保留 15px 而略小於視窗；沒有橫向內容溢出。

| 畫面 | scrollHeight | 六個釘選下緣 |
| --- | --- | --- |
| 3840×2160 | 2160 | 2107px |
| 2560×1600 | 1600 | 1547px |
| 2560×1440 | 1440 | 1387px |
| 1920×1280 | 1280 | 1227px |
| 1920×1200 | 1200 | 1147px |
| 1920×1080 | 1080 | 1027px |
| 平板 1024×768 | 768 | 715px |
| 平板 768×1024 | 1024 | 971px |
| 手機 390×844 | 844 | 798px |
| 小手機 320×568，修正後 | 568 | 522px |

320×568 原有第二排磁貼從 473px 開始而第一排到 489px，重疊 16px，第二排又延伸至操作列。已只針對短手機保留足夠下排高度，修正後第一排 367–441px、第二排 448–522px，操作列從 530px 開始。小尺寸氣象溫度同步縮小，避免和右上選項重疊。

瀏覽器實測：初始 activeElement 是 BODY 且沒有鍵盤導覽樣式；第一個 ArrowDown 能聚焦工作室入口並顯示單一白框；滑鼠點收藏後移除鍵盤樣式。設定視窗置中、儲存後可關閉，Steam 搜尋篩選正常。氣象預覽成功讀取測試環境 IP 的天氣，該位置不是使用者實體所在地。

## 測試與範圍

全套測試 232 項通過（入口網站 192、保留編輯器 40）。之後修正首次方向鍵導覽及小手機配置，相關 25 項測試通過；最終建置及 Worker 驗證通過。其他 39 個頁面逐一比對，只更新發布版號，不修改其內容與功能。沒有改動既有音訊封裝、編輯器或共用 UI。
