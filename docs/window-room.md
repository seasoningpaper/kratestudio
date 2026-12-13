# 窗邊的小房間 — Phaser 重建

單一窗邊房間，Phaser 3.90.0，`pixelArt:true`、`antialias:false`、`roundPixels:true`。攝影機只使用 2–5 整數倍縮放；桌面置中，窄螢幕跟隨角色。Phaser AUTO 在 WebGL 不可用時改用 Canvas；所有情境均使用 PNG 圖層，沒有手繪家具／地板圖形。舊版場景、任務、網頁導覽及資訊欄已移除。

全部美術來自 Pixel-Boy / AAA 的 Ninja Adventure 完整 CC0 素材包。完整來源、ZIP SHA-256、原圖裁切、組合及時光調色記錄在遊戲 assets/pack/SOURCE.json，授權原文亦隨附。沒有混用 LimeZu 或 PIPOYA 舊圖。暖燈與互動描邊為來源 PNG 輪廓的衍生圖，不使用 runtime graphics 繪製。Phaser MIT 授權保存在 vendor/。

WASD／方向鍵使用 `KeyboardEvent.code`、keydown／keyup 與 preventDefault。移動依 deltaTime，斜向正規化，分開處理 X／Y 碰撞。E 或空白互動；B 切換布置，R 旋轉選取家具；點擊介面後 blur 並將焦點送回 canvas。失焦、換頁與相簿會清除按鍵，避免持續走動。

滑鼠點地面自動尋路；點小貓、茶几或收音機會走近再互動。布置模式拖曳所有家具與盆栽，無效放置退回原位，有效放置有縮放回彈。旋轉使用同一份碰撞尺寸驗證，搬動家具後若貓咪受阻會將牠移至可走位置。地毯與抱枕允許通行。

窗戶或天氣按鈕切換早晨、日落、雨夜；窗景、室內配色、斜射光、窗外雨滴與夜燈同步。小貓會散步、打盹，撫摸後冒愛心並播放 Web Audio 呼嚕音效；前三次撫摸依序解鎖貓跳台、毛線球與小魚抱枕。泡茶後持續有 PNG 水蒸氣動態。收音機循環切換合成 Lo-Fi、合成雨聲、關閉；不自動播放聲音。

拍照時隱藏 HUD／互動提示，使用 Phaser renderer snapshot，照片以來源材質合成拍立得相框。相簿最多保留 12 張，空間不足時嘗試保留 3 張，仍不足則明確提示。相簿與佈置只儲存在目前瀏覽器，沒有雲端同步。新 key 是 `krate.window-room.phaser.v1`，舊版存檔未刪除。

八項自動測試覆蓋儲存驗證、初始佈置、斜向速度、deltaTime、持續碰撞、貼牆滑行、放置及旋轉、三項解鎖、互動尋路、Phaser 設定、實體鍵位、三個 HUD、PNG 素材規則與網站發布路由。瀏覽器驗證另記於交付說明。這是可玩的網頁版本；沒有宣稱商店商業驗收、女性玩家留存或使用者研究已完成。

## 本次瀏覽器驗證

已在雲端瀏覽器的 Phaser Canvas 回退模式實測。長按 W 在桌邊停止（84,121.70），D 走到右牆（323.44），S 到下牆（227.87），A 橫越房間；碰撞狀態皆為 false。點擊天氣、布置及相簿並關閉後，WASD 焦點仍回到 canvas。拖曳盆栽、R 旋轉、滑鼠尋路泡茶、書桌收音機切換至 Lo-Fi、E／空白摸貓、三件擺設解鎖、拍照相簿與重新整理恢復皆已驗證。截圖保存在遊戲目錄 preview.jpg（實際瀏覽器畫面），cover.png 同步更新。WebGL 路徑由 Phaser AUTO 提供，本環境無法實測 WebGL；未做商業使用者驗收。
