# 創作者桌面 0.7.2_r2

本次以 2017–2021 年 Xbox One 為研究範圍，主要採用 2020 年 Home 的大磁貼、橫向最近使用列與下方內容區塊。其他 39 個頁面的內容只更新發布版號，既有鋼琴、作品集、工具及共用導覽沒有改版。

## 文件與採用方式

| 文件 | 本版採用 |
| --- | --- |
| [Xbox Wire 2017-08-07](https://news.xbox.com/en-us/2017/08/07/latest-xbox-update-releases-insiders-starting-today/) | 可自訂區塊、Guide、快速導覽 |
| [Xbox Wire 2020-02-25](https://news.xbox.com/en-us/2020/02/25/february-2020-xbox-one-update/) | 簡化 Home、大型目前項目、最近使用橫列、下方釘選 |
| [Xbox Wire 2020-08-25](https://news.xbox.com/en-us/2020/08/25/xbox-one-and-xbox-series-x-new-digital-experience/) | 整理後的 Guide、清楚焦點、統一字體與小圓角 |
| [Xbox Wire 2021-10-21](https://news.xbox.com/en-us/2021/10/21/october-2021-xbox-update/) | 快捷設定與可及性入口。文中的 4K Home 屬 Series X，未誤列為 Xbox One 功能 |
| [Microsoft Learn：Timing and easing](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing) | 參照 Fluent 動畫慣例：250ms 進場、167ms 焦點、125ms 關閉。這是網頁改編值，沒有宣稱取得 Xbox 原始碼或精確時序 |
| [GeoJS：Geo endpoint](https://www.geojs.io/docs/v1/endpoints/geo/) | IP 位置第三備援，字串經緯度驗證 |
| [Open-Meteo API](https://open-meteo.com/en/docs) | 依位置讀取 current temperature_2m 與 weather_code，顯示資料時間與模式資料來源 |
| [MDN：getCurrentPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition) | 僅在使用者點擊定位時請求權限，處理拒絕、逾時與中止 |

## 圖片和程式比對

參考 [Windows Central 的 February 2020 Xbox One 截圖](https://cdn.mos.cms.futurecdn.net/g9vPbGkkQAsj4EHdqJYk3K.jpg)，與 1920×1080 新頁在本機預覽並排檢視。圖片只用於 QA，沒有發布到正式網站。官方 Xbox Wire 對應圖下載回應 403，因此視覺檢查使用這份相同時期的公開截圖，文件依據仍是 Xbox Wire。

| 項目 | 2020 參考 | 新頁 |
| --- | --- | --- |
| 主區 | 大型封面在左，最近使用磁貼底部對齊 | 左側目前項目、右側五個最近/常用入口 |
| 次區 | 橫向推薦內容區塊 | 三個既有本站入口 |
| 釘選 | Pins 位於後續區塊 | 六個指定項目直接同屏可見 |
| 焦點 | 單一高對比外框 | 單一主題色外框，焦點縮放與過渡 |
| 動態 | Fluent 導覽與區塊轉場 | 分頁橫移、逐項進場、Guide 滑入、視窗進出、提示滑入 |

以 DOM 邊界量測尺寸和溢出，沒有用圖片相似度數字冒充功能驗收。

| 實際預覽尺寸 | 頁面 scrollHeight | 六個釘選下緣 | 結果 |
| --- | --- | --- | --- |
| 1920×1080 | 1080 | 1022.98px | 完整顯示 |
| 1920×1200 | 1200 | 1142.98px | 完整顯示 |
| 390×844 | 844 | 794px | 三欄兩列，無橫向溢出 |
| 320×844 | 844 | 794px | 三欄兩列，無橫向溢出 |
| 768×844 | 844 | 787px | 六個項目完整顯示 |

全站既有 stable scrollbar gutter 保留 15px，因此 scrollWidth 可小於 viewport width；不是內容被迫橫向捲動。設定視窗在 1348×936 可用內容區中的邊界為 x349、y218.08、650×499.83，水平垂直置中。

## 功能

- 首頁、收藏、全部應用程式、搜尋、分類、排序、Guide、最近使用、通知、記事本和個人化設定。
- 釘選新增/移除、拖曳排序、Alt+方向鍵移動、寬度、編輯完成/取消。
- 預設釘選依序為 YouTube、Steam、Netflix、Canva、銘傳學生資訊、即時氣象。
- 五個外站使用新分頁開啟原站，包含使用者指定的完整銘傳網址。未把不允許嵌入的外站硬塞進 iframe。
- 舊資料只升級一次釘選清單，保留記事本、名稱及主題；升級後仍可自行編輯。
- IP 依序使用 ipapi.co、ipwho.is、GeoJS。臺灣位置優先取既有中央氣象署 API 附近 70km 內有效觀測；海外或觀測不可用時用 Open-Meteo，明示模式資料。
- 有效天氣包含時間及來源。資料過期、不合法、定位拒絕均不虛構溫度。每五分鐘更新，背景分頁暫停請求，返回時補更新；新請求中止舊回應，避免競態。
- GPS 僅依使用者手勢取得。位置不寫入 localStorage。Open-Meteo 模式查詢需要將座標傳至該服務；臺灣有效 CWA 觀測路徑只在瀏覽器比對測站。
- 動畫可關閉，尊重系統 prefers-reduced-motion。Keyboard 與 Standard Gamepad 輸入保留，沒有聲稱已用實體手把驗收。
- 創作者自有 UI 與模組不含 U+30FB 分隔字元。未修改使用者沒有授權的其他頁面文案。

## 驗證

全套 230 項測試通過（入口網站 190、保留編輯器 40）。之後因實際瀏覽器 IP 查詢失敗，增加 GeoJS 備援及錯誤狀態修正；再跑相關 23 項測試全數通過，其中包含新增的第三來源備援案例。最終建置及 Worker ESM 驗證通過。

瀏覽器實際操作：設定儲存/關閉、收藏編輯/取消、搜尋 Steam、首頁/收藏切換、天氣視窗開關與來源呈現。GeoJS 備援後，雲端瀏覽器取得自身網路位置 United Kingdom，Open-Meteo 回傳 1.9°C、陰天、11/27 10:15；這是測試環境的 IP 結果，不代表使用者所在地。GPS 成功/拒絕及過期資料有自動化測試，沒有假稱取得使用者實體位置。

YouTube、Steam、Netflix 圖示來源為 [Simple Icons](https://github.com/simple-icons/simple-icons) CC0 路徑，存成本機 SVG；Canva 和 MCU 使用文字標記，不宣稱是官方完整商標素材。沒有新增外部 UI 框架或遠端執行腳本。既有音訊 SF2 與 Worker 分資產壓縮封裝保持不變。

此為可操作的網頁桌面，不提供 Xbox Live、主機電源、安裝主機遊戲、Party 語音等需要原生系統或服務授權的能力。
