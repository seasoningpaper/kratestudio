# 創作者桌面 0.7.2 — Xbox One 研究與實作

研究基準：2015 年 New Xbox One Experience。此頁是 Krate Studio 的網頁桌面，使用既有作品與工具；並非 Xbox 系統或 Xbox Live 用戶端。

## 實際參閱文件

| 來源 | 採用內容 |
| --- | --- |
| [Xbox Wire：New Xbox One Experience 預覽，2015-09-18](https://news.xbox.com/en-us/2015/09/18/the-new-xbox-one-experience-starts-rolling-out-to-preview-today/) | 最近使用、Pins、Guide 快捷入口、按鍵減量 |
| [Xbox Wire：Home 與 Guide，2015-11-02](https://news.xbox.com/en-us/2015/11/02/new-xbox-one-experience-in-10-days/) | 左側 Guide、主畫面內容階層、LT/RT 快速跳轉 |
| [Microsoft Learn：Designing for Xbox and TV](https://learn.microsoft.com/en-us/previous-versions/windows/uwp/xbox-apps/designing-for-tv) | 10-foot 簡潔原則、深色介面、邊緣安全區、方向焦點、尺度 |
| [Microsoft Learn：Gamepad and remote control interactions](https://learn.microsoft.com/en-us/windows/apps/develop/input/gamepad-and-remote-interactions) | A 選取、B 返回、方向鍵移動、Menu 情境選單 |
| [MDN：Using the Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API) | Standard mapping、每幀讀取新狀態、連線/斷線、按鈕與搖桿 |

## 圖片比對

視覺基準使用 [Xbox One 2015 E3 dashboard 原始截圖](https://articles.gamerheadquarters.com/images/gear/xboxone/dash1.jpg)，來源為 [Gamerheadquarters 的 Xbox One UI Update E3 2015 報導](https://articles.gamerheadquarters.com/article198xboxoneuiupdatee32015.html)。圖片僅供本次本機 QA 對照，未作為網站素材發布。

Microsoft Learn 的 `xbox-home-screen.png` 雖標示 Home，實際檢視為 OneGuide 影音畫面，因此沒有把它當成 Home 磁貼版面的基準。

程式檢查與圖片對照分開：瀏覽器將 1920×1080 參考圖與同尺寸新頁並排，讀取 DOM 的實際邊界、主磁貼/推薦磁貼比例、可視區與溢出。這不是像素相同比對：品牌、圖片、內容與底部收藏的展開方式刻意使用本站資料。

| 視覺項目 | 參考圖 | 0.7.2 對應 |
| --- | --- | --- |
| 主內容階層 | 大型主磁貼 + 右側 3 項內容 | 主作品/最近使用 + 3 個本站入口 |
| 導覽 | 左側 Guide、上方分頁 | 左側 Guide、首頁/收藏/全部應用程式 |
| 視覺 | 深色、方正、清楚焦點 | 深色、綠色預設強調、單一白色焦點框 |
| 收藏 | Pins 位於 Home 下方 | 首頁直接顯示前 6 項，其餘在收藏頁 |
| 品牌與作品 | Xbox、遊戲封面 | Krate Studio、既有創作素材與工具 |

## 可操作功能

- 首頁、我的收藏、全部應用程式；分類、名稱/最近使用排序。
- 12 個實際入口；既有頁面在應用程式視窗中載入，可返回桌面或在完整頁面開啟。
- 搜尋標題、說明及應用程式 ID；沒有結果時顯示空狀態。
- 釘選/取消、拖曳排序、Alt+方向鍵排序、加寬/標準尺寸、完成與取消編輯。
- Guide、最近使用、實際操作通知、清除通知。
- 個人名稱、主題色、背景、磁貼密度、減少動畫與可選操作音效。
- 記事本自動儲存；恢復桌面設定保留筆記，不清除其他工具的資料。
- 網路校時、臺灣日期、連線狀態、瀏覽器全螢幕。
- 鍵盤與 Standard Gamepad；搖桿 deadzone、按下邊緣觸發、方向長按重複、離開分頁停止輪詢。
- 原站導覽收在 Guide，其他頁面的導覽不變。

## 實作範圍與限制

Xbox 帳戶、購買、好友、Party 語音、主機電源與安裝遊戲依賴主機/服務授權，不做虛構按鈕。本頁實作可運作的網站對應功能。控制器有自動化輸入映射測試；未以實體 Xbox 控制器完成硬體驗收。

資料只存於此瀏覽器的 `krate.creator.dashboard.072`；不讀取其他網站瀏覽紀錄。不載入外部 UI 框架或遠端腳本。範圍測試比對 39 個其他頁面，只允許發布版號由 0.7.1_r14 更新到 0.7.2。

## 最終驗證結果

- 現行測試 220 項通過（入口網站 180、保留編輯器 40）；包含資料正規化、有效路由、範圍比對、搜尋、開啟/返回、釘選、編輯取消、記事本、焦點、控制器按鈕邊緣與拖曳。
- 瀏覽器實測：搜尋 MIDI 能找到線上鋼琴；鋼琴 iframe 正常載入；返回桌面卸載 iframe。收藏的 Alt+方向鍵排序可取消還原。記事本自動儲存、設定與恢復預設正常。
- 1920×1080：桌面高度 1080，頁面 scrollHeight 1080；主磁貼 1194.69×643.28，右側各 426.69×209.09，主磁貼/推薦寬度比為 2.80。參考圖主區約 1110×647、右側約 376 寬，寬度比約 2.95。差異來自保留六個收藏入口同屏可見的網頁版配置。
- 1920×1200：頁面 scrollHeight 1200，底部提示列結束於 1200，無垂直溢出。
- 390×844、320×844：scrollHeight 均為 844，沒有橫向溢出；保留 stable scrollbar gutter，因此內容區分別為 375、305px。手機工作室按鈕可開啟 Guide，設定、通知、說明、原站導覽均可到達。
- 全螢幕 API 在此次雲端瀏覽器被拒絕；已驗證失敗時的使用者回饋，未宣稱此次全螢幕成功。可用性仍取決於實際瀏覽器與使用者手勢。
- 圖片比對已以瀏覽器並排顯示參考圖與同尺寸新頁；沒有以數值相似度冒充設計或功能驗收。
