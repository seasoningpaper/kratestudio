# Krate Studio 0.7.1_r12：30 站研究與採用紀錄

檢視日期：2026-11-27（臺灣時間）。研究目的：修復創作者頁的構圖與裝飾，保留既有內容與六個互動場景。其他頁面的內容與功能不在改版範圍。

## 檢視方式與限制

- 已逐站開啟下列 30 個不同的日本 VTuber／虛擬藝人官方網站，讀取首頁 DOM、樣式及 script 引用，並取得公開 HTML 與代表性 CSS／JS。並非以同一站的 30 個成員頁湊數。
- 實際按 F12 時，Chrome 顯示「DevTools not allowed on this page / Your organization has blocked the use of DevTools on this page」。因此**沒有完成「30 站都按 F12」這個字面要求**。未修改瀏覽器管理政策；改以正常可讀取的公開資產進行分析。
- VEE、ななはぴ回傳 403，兩站不計入完成數，另以ゆにれいど！及 APP LAND 補足。
- 部分網站有長進場或影片載入；初始畫面不等於最終排版。重看了 hololive、ミリプロ、ハコネクト、Varium、Palette 等載入後狀態。這份紀錄不宣稱測完外站所有分頁與所有功能。
- 「載入某套件」與「某個效果一定由該套件執行」分開看待。壓縮 bundle 可證明其包含的程式，無 source map 時不虛構原始模組名稱。
- 公開原站圖片、文字與整份程式不移植；以自有 SVG、原有站內素材與既有原生架構實作同類方法。

## 逐站結果

| 站點 | 構圖／裝飾觀察 | HTML、CSS、JS 證據 | 本次決策 |
|---|---|---|---|
| [hololive](https://hololive.hololivepro.com/) | 主視覺與斜切影片、背景圖案、短章節標題分層。 | WordPress 主題；common.css／pages.css；script_swiper.js 初始化 Swiper。 | 參考藍白舞台與前後層次；不複製影片、標誌或導覽。 |
| [NIJISANJI](https://www.nijisanji.jp/) | 橫向活動輪播；標題與內容分區明確。 | Next.js chunks／CSS modules；外連 SVG 以 mask-image 著色。 | 保留語意化標題與 SVG；不套用整套入口網站或會員系統。 |
| [VSPO](https://vspo.jp/) | 視覺、粒子與切換效果各自一層。 | 主題 main.css 有 .particle 的 clip-path；載入 GSAP、Swiper、vanilla-tilt。 | 參考裝飾與內容分層；不引入持續粒子與傾斜運算。 |
| [Specialite](https://specialite.games/) | 像素、點陣、幾何圖形圍繞主題；裝飾不等於功能卡片。 | style.css 的 .md-ttl__fes:before 使用 kira_lefttop.svg；bundle.js 含 Slick。 | 採用標題偽元素＋原創 SVG 舞台裝飾；不搬運原站素材。 |
| [Neo-Porte](https://neo-porte.jp/) | 人物／影片與大字分層，切角與暗色視覺配合。 | app.css 的影片縮圖有 mask-image；app.bundle.js 使用 IntersectionObserver。 | 採用局部裁切、可見區觀察；不採用暗色影像遮罩。 |
| [774](https://www.774.ai/) | 大幅舞台影像、標誌與短介紹疊放。 | Wix Thunderbolt／React；CSS 主要嵌在 HTML style；已讀取該 inline CSS。 | 只參考內容與圖像層次；不更換現有網站架構。 |
| [ReAcT](https://www.v-react.com/) | 清晰章節導覽，主視覺下接 NEWS／ACTIVITIES／ARTIST。 | WordPress mikai 主題；animate.css、Magnific Popup、wow.js、script.js 的 script 引用可見。 | 保持短章節名稱與原生按鈕；不照抄 CMS。 |
| [NoriPro](https://noripro.jp/) | 以斜紋、人物圖與規律的進場建立辨識度。 | style.css 的 .p-talent__thumb:before 用 repeating-linear-gradient；common.js 有 IntersectionObserver。 | 採用局部斜紋與一次性標題進場；不是無限飄動。 |
| [Aogiri](https://vhs-city.com/aogirihighschool/) | 影片、網點及標誌組成主視覺。 | 重新導向 vhs-city.com/aogirihighschool；Nuxt 資產；entry CSS 有遮罩，JS 有可見區觀察。 | 參考前景／背景的裝飾密度；不加入高負擔影片。 |
| [RIOT](https://riot-music.com/) | 音樂藝人視覺、大標題與照片裝飾各自有節奏。 | _assets/css/style.css 的藝人圖周圍引用 bg_particle.png；bundle.js。 | 採用圖片外圍裝飾，不將所有內容包成同一種卡片。 |
| [Million](https://milpr.com/) | 人物在前，幾何與網點在後，字與人物有專屬位置。 | Nuxt／Studio 結構；分離 entry CSS 與 routes CSS；主程式含 IntersectionObserver。 | 採用分層人物構圖與響應式重新排位；不複製整體版型。 |
| [Haconect](https://haconect.com/) | 多圖輪播，下方另有專用背景素材。 | index.css 的 .wrapper-inner 以三張圖片分別定位上中下背景；common／index／member JS。 | 採用局部背景配景與不同場景畫面；不採用其圓角框與陰影。 |
| [Varium](https://varium.jp/) | 多人主視覺下緣以曲線切出下個區塊。 | common.css 含 clip-path 動畫；common.js 載入時呼叫 AOS.init；index.js 與 Slick 引用。 | 採用帶節奏的區塊銜接與局部裁切；不引入 AOS。 |
| [Palette](https://paletteproject.jp/) | 人物合照、圖形主題與標題兩側裝飾。 | style.css／pcstyle.css／spstyle.css 分離；.section-h2::after 引用手機版標題圖片；Swiper 引用。 | 參考標題裝飾與手機版重排；避免移用全站配色。 |
| [Kamitsubaki](https://kamitsubaki.jp/) | 黑白、留白及精準的藝術家資訊層級。 | main.css 的 .content_title:before 以 ico_blacket.svg 作 mask；載入 GSAP／ScrollTrigger／Swiper。 | 採用 SVG 與文字層級；黑白視覺不符合 Krate 品牌，故不照搬。 |
| [KizunaAI](https://kizunaai.com/) | 人物、格線、像素心形與底部資訊各佔獨立圖層。 | pc.css／sp.css；ScrollMagic、common.js；影片進度事件可見。 | 採用背景格線與人物層次；不移用心形素材與 3D 播放架構。 |
| [Holostars](https://holostars.hololivepro.com/) | 斜線、幾何紋理與中心輪播。 | common.css、pages.css；script_swiper.js 為 .fv_swiper 建立 Swiper。 | 參考斜向裝飾節奏；保留本頁原有場景，不增加輪播依賴。 |
| [VOMS](https://voms.net/) | 簡單標誌、直接的直播列表與角色介紹。 | WordPress voms 主題；style.css 的 loading.gif；common.js 與 YTPlayer。 | 作為資訊量對照；本次不採用大段直播列表或載入遮罩。 |
| [Uomusume](https://uomusume.com/) | 水色主題貫穿背景、人物與海洋圖形。 | style.css／index.css；include.js 更新視窗高度；script／loading／top-animate JS。 | 採用一個主題貫穿舞台的原則；不混入無關主題裝飾。 |
| [Mahoroba](https://mahoroba.world/) | 標誌先行，成員與資訊以固定欄位整理。 | WordPress＋Elementor；frontend、widget scripts 與 inline CSS。 | 只取內容分類清楚的做法；不安裝頁面編輯器。 |
| [LIVEUNION](https://liveunion.jp/) | 多張藝人影像形成舞台，標誌置於上層。 | style.css 的 .home .fv .logo 使用 logo.svg 的 mask；common.js 與 Swiper。 | 參考圖層關係；不採用遮暗整頁或自動輪播。 |
| [MEWLIVE](https://mewlive.jp/) | 視覺、直播／消息與成員內容分區。 | Swiper／Fancybox；common CSS 與動態 script，含依 data-seg 切換消息列表的事件。 | 保留原生互動與明確狀態；不加入第三方社群嵌入。 |
| [AiRY](https://airypro.jp/) | 成員大合照與高彩度背景，NEWS 清楚另起一區。 | WordPress／Gutenberg；區塊 inline CSS、內容列表及動畫外掛 script。 | 參考大視覺銜接章節，不採其粉紅高彩度。 |
| [FirstStage](https://firststage-pro.com/) | 主視覺輪播與細短的進度提示。 | fsp-theme style.css、general-sans.css、bundle.js 內 Slick。此處只研究仍可開啟的網站設計，不宣稱專案仍營運。 | 短標題、清晰操作可參考；不新增輪播或載入畫面。 |
| [Nyantasia](https://clan-entertainment.com/nyantasia/) | 角色、材質背景與小型裝飾建立同一個世界觀。 | Nuxt；entry CSS 的 footer 使用 bg-noise2.png；JS 內 GSAP 與 IntersectionObserver。 | 採用主題一致的裝飾與可見區控制；不複製其材質。 |
| [RKMusic](https://rkmusic.jp/) | 網點字樣與藝人標誌；黑白對比為主。 | 主題 settings／style CSS；swiper-bundle_8.min.js 與 script.js。 | 參考材質與字階，但不採黑白風格或膠囊導覽。 |
| [Sinsogumi](https://sinso.tokyo/sinsogumi/) | 每一組人物有自己的相框、遮罩與出場方式。 | top.css 的 .l-families__frame_mask；common.js 用 IntersectionObserver；top.js 有 WebGL 與橫向 ScrollBooster。 | 保留六場景的不同構圖；不搬入 WebGL、重相框或滾動劫持。 |
| [GEMSCOM](https://gemscompany.jp/) | 標誌與剪角式資訊標籤，簡短入口。 | 主題 style.css 含 clip-path；common.js、Slick。 | 參考局部剪角，不使用漸層全屏背景。 |
| [Uniraid](https://uniraid.jp/) | 以書本為世界觀入口，進入後延續相同裝飾語彙。 | 主題 index/style.css 有 clip-path／mask-image；script／library bundles 可見。 | 採用主題一致性；不增設必點入場門或聲音。 |
| [Appland](https://appland.co.jp/) | 影片展示角色與虛擬製作，再接公司／人才資訊。 | WordPress SWELL；main CSS、Swiper／luminous 與站內 JS。 | 參考視覺與資訊分區；不採其公司入口版型。 |

## 精確採用到哪裡

| 來源方法 | r12 實作位置 | 與原站不同之處 |
|---|---|---|
| Specialite：以背景圖片和標題偽元素組合裝飾 | `apps/portal/images/creator-stage-r12.svg`、`.creator-hero`、`.creator-intro h1::after` | 原創格線、筆觸、圓弧和切片；沒有複製骰子、像素圖或商標。 |
| ミリプロ：人物、幾何背景及短介紹分層 | `.creator-hero-inner`、`.creator-intro`、`.creator-keyvisual` | 用既有 Krate 畫稿少女；桌面左右配置、手機上下重排。 |
| のりプロ：重複斜紋與可見區觀察 | `.creator-scenes::before`、`.school-grid`、`creator-scenes.js` 的 IntersectionObserver | 只讓標題輕移一次；基本內容一直可見，停用 JS 仍可讀。 |
| Varium／Neo-Porte：局部裁切以銜接區塊 | `.scene-expression`、`.scene-camera`、`.scene-storyboard` 的 `clip-path` | 僅裝飾視覺區，不裁切按鈕、文字及焦點。 |
| ハコネクト／にゃんたじあ：主題配景依區域設計 | 六個既有 `.creator-scene-visual` | 同一藍白主題中的表情、照片、相簿、觀景窗與分鏡各有構圖，不是六個相同的功能卡片。 |

## 保留、修正與驗收

- 恢復 r10 原有六場景與表情／快拍／四季／對焦／分鏡互動，取代 r11 刪減後只剩三張圖的版本。
- 原有素材、作品／近況／聯絡入口，以及圖片放大檢視保留。短介紹沿用既有文字，不編造人物履歷、活動紀錄或評價。
- 刪除重複段落與額外裝飾口號。場景標題保留；重播以具可讀名稱的 SVG 按鈕表示。
- 無發光控制框、無大型圓角托盤、無沉重陰影、無第三方動畫依賴、無新的必經載入頁。
- `prefers-reduced-motion` 停止非必要動畫；切到背景或離開頁面清理計時器；按鈕保留鍵盤操作與可見焦點。
- 檢查桌面、手機版的溢出、圖片比例、按鍵尺寸、季節切換、快速重播及動態偏好。

## 可核對的原始檔網址

下列為實際成功下載的公開代表性檔案。完整回應 SHA-256、大小、HTTP 狀態與時間見同目錄 `creator-research-sources-071r12.json`。不將整份他站程式打包重發。

### hololive

- CSS：[公開檔案](https://hololive.hololivepro.com/wp-content/themes/hololive/css/common.css?0318)；18,650 字元。
- JS：[公開檔案](https://hololive.hololivepro.com/wp-content/themes/hololive/js/swiper.js)；314,068 字元。

### NIJISANJI

- CSS：[公開檔案](https://www.nijisanji.jp/_next/static/css/ca3c5dbd180e8685.css)；195,432 字元。
- JS：[公開檔案](https://www.nijisanji.jp/_next/static/chunks/framework-e952fed463eb8e34.js)；140,000 字元。

### VSPO

- CSS：[公開檔案](https://vspo.jp/wp-content/themes/vspo/assets/css/main.css?v=1789114623)；125,992 字元。
- JS：[公開檔案](https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js)；71,520 字元。

### Specialite

- CSS：[公開檔案](https://specialite.games/wp/wp-content/themes/specialite-theme/_assets/css/style.css?2026-11-26-16-00-46)；325,633 字元。
- JS：[公開檔案](https://specialite.games/wp/wp-content/themes/specialite-theme/_assets/js/bundle.js?2026-11-26-16-00-46)；160,968 字元。

### Neo-Porte

- CSS：[公開檔案](https://neo-porte.jp/wp-content/themes/neo-porte_v0/assets/css/app.css?ver=51317010)；295,543 字元。
- JS：[公開檔案](https://neo-porte.jp/wp-content/themes/neo-porte_v0/assets/js/lib.js?ver=51317010)；144,128 字元。

### 774

- CSS：在 HTML 內嵌，未偽造外部檔案。
- JS：[公開檔案](https://static.parastorage.com/unpkg/react-dom@18.3.1/umd/react-dom.production.min.js)；131,835 字元。

### ReAcT

- CSS：[公開檔案](https://use.fontawesome.com/releases/v5.6.3/css/all.css?ver=5.6.3)；53,592 字元。
- JS：[公開檔案](https://www.v-react.com/wp-content/plugins/data-tables-generator-by-supsystic/app/assets/js/dtgsnonce.js?ver=0.01)；41 字元。

### NoriPro

- CSS：[公開檔案](https://noripro.jp/wp-content/themes/noripro_2_7_2/style.css?v2.7.2)；110,547 字元。
- JS：[公開檔案](https://noripro.jp/wp-content/themes/noripro_2_7_2/js/common.js?v2.7.2)；15,108 字元。

### Aogiri

- CSS：[公開檔案](https://vhs-city.com/aogirihighschool/_nuxt/entry.0v98-ydX.css)；32,284 字元。
- JS：[公開檔案](https://vhs-city.com/aogirihighschool/_nuxt/D79oSHIC.js)；207,735 字元。

### RIOT

- CSS：[公開檔案](https://riot-music.com/_assets/css/style.css?2026-11-26-16-01-26)；224,614 字元。
- JS：[公開檔案](https://riot-music.com/_assets/js/bundle.js?2026-11-26-16-01-26)；307,910 字元。

### Million

- CSS：[公開檔案](https://milpr.com/_nuxt/routes.D9DVXBn2.css)；25,882 字元。
- JS：[公開檔案](https://milpr.com/_nuxt/BWHSK6II.js)；82,485 字元。

### Haconect

- CSS：[公開檔案](https://haconect.com/wp/wp-content/themes/haconect/css/index.css?version=20250915)；19,435 字元。
- JS：[公開檔案](https://webfonts.xserver.jp/js/xserver.js)；19,987 字元。

### Varium

- CSS：[公開檔案](https://varium.jp/wp-content/themes/varium/css/common.css?ver=250814)；59,458 字元。
- JS：[公開檔案](https://unpkg.com/aos@2.3.1/dist/aos.js)；14,239 字元。

### Palette

- CSS：[公開檔案](https://paletteproject.jp/wp-content/themes/palette-project-web-site/style.css?v=19)；64,412 字元。
- JS：[公開檔案](https://platform.x.com/widgets.js)；93,966 字元。

### Kamitsubaki

- CSS：[公開檔案](https://kamitsubaki.jp/assets/css/main.css?1.0.9)；78,797 字元。
- JS：[公開檔案](https://cdnjs.cloudflare.com/ajax/libs/mixitup/3.3.1/mixitup.js)；352,816 字元。

### KizunaAI

- CSS：[公開檔案](https://kizunaai.com/2026/wp-content/themes/ka_official/assets/css/pc.css)；62,268 字元。
- JS：[公開檔案](https://kizunaai.com/2026/wp-content/themes/ka_official/assets/js/ScrollMagic.min.js)；17,293 字元。

### Holostars

- CSS：[公開檔案](https://holostars.hololivepro.com/wp-content/themes/holostars/css/common.css?1020)；14,570 字元。
- JS：[公開檔案](https://holostars.hololivepro.com/wp-content/themes/holostars/js/script.js?0214)；3,936 字元。

### VOMS

- CSS：[公開檔案](https://voms.net/wordpress/wp-content/themes/voms/css/style.css?1247)；98,086 字元。
- JS：[公開檔案](https://voms.net/wordpress/wp-content/themes/voms/js/common.js?1623)；9,852 字元。

### Uomusume

- CSS：[公開檔案](https://uomusume.com/assets/css/index.css)；12,608 字元。
- JS：[公開檔案](https://uomusume.com/assets/js/include.js)；8,060 字元。

### Mahoroba

- CSS：[公開檔案](https://mahoroba.world/wp-content/plugins/flexy-breadcrumb/public/css/flexy-breadcrumb-public.css?ver=1.2.1)；3,355 字元。
- JS：[公開檔案](https://mahoroba.world/wp-content/plugins/ele-custom-skin/assets/js/ecs_ajax_pagination.js?ver=3.0.0)；3,421 字元。

### LIVEUNION

- CSS：[公開檔案](https://liveunion.jp/assets/css/style.css)；45,339 字元。
- JS：[公開檔案](https://liveunion.jp/assets/js/common.js)；6,638 字元。

### MEWLIVE

- CSS：[公開檔案](https://mewlive.jp/assets/css/style.css?1795708963)；78,637 字元。
- JS：[公開檔案](https://mewlive.jp/assets/js/common.js?1795708963)；12,747 字元。

### AiRY

- CSS：[公開檔案](https://airypro.jp/wp-content/plugins/content-views-query-and-display-post-page/public/assets/css/cv.css?m=1788377158)；87,144 字元。
- JS：[公開檔案](https://s0.wp.com/wp-content/js/bilmur.min.js?m=202648)；13,414 字元。

### FirstStage

- CSS：[公開檔案](https://firststage-pro.com/manage/wp-content/themes/fsp-theme/assets/css/style.css?2026-11-26-16-02-46)；257,865 字元。
- JS：[公開檔案](https://firststage-pro.com/manage/wp-content/themes/fsp-theme/assets/js/bundle.js?2026-11-26-16-02-46)；162,156 字元。

### Nyantasia

- CSS：[公開檔案](https://clan-entertainment.com/nyantasia/_nuxt/entry.Bxt4TtFN.css)；4,787 字元。
- JS：[公開檔案](https://clan-entertainment.com/nyantasia/_nuxt/BefZxMKG.js)；350,132 字元。

### RKMusic

- CSS：[公開檔案](https://rkmusic.jp/wp/wp-content/themes/rk_music_official/css/settings.css)；2,289 字元。
- JS：[公開檔案](https://rkmusic.jp/wp/wp-content/themes/rk_music_official/js/script.js)；34,633 字元。

### Sinsogumi

- CSS：[公開檔案](https://sinso.tokyo/wp/wp-content/themes/sinso/assets/css/sinsogumi/top.css?v=202610221638)；53,738 字元。
- JS：[公開檔案](https://sinso.tokyo/wp/wp-content/themes/sinso/assets/js/vendor.js)；579,580 字元。

### GEMSCOM

- CSS：[公開檔案](https://gemscompany.jp/wp-content/themes/GEMSCOM/assets/css/style.css)；47,009 字元。
- JS：[公開檔案](https://kit.fontawesome.com/5309377291.js)；16,569 字元。

### Uniraid

- CSS：[公開檔案](https://uniraid.jp/wp-content/themes/uniraid/assets/css/index/style.css?ver=20261126160814)；115,513 字元。
- JS：[公開檔案](https://uniraid.jp/wp-content/themes/uniraid/assets/js/common/lib.js?ver=20261126160814)；123,346 字元。

### Appland

- CSS：[公開檔案](https://appland.co.jp/wp-content/themes/swell/build/css/main.css?ver=2.16.0)；83,431 字元。
- JS：[公開檔案](https://appland.co.jp/wp-content/themes/swell/build/js/main.min.js?ver=2.16.0)；16,925 字元。

