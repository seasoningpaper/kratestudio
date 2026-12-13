# SearXNG 部署與網站連接

狀態：部署檔及網站介面已準備；尚未提供正式主機，因此沒有已部署的自架實例。目前正式網站會使用既有公開搜尋備援。此工作環境沒有 Docker，未執行容器啟動測試；JSON 介面、授權標頭與失敗備援已用自動化測試驗證。

需要一台能執行 Docker Compose 的 Linux 主機、已指向該主機的網域，以及可用的 80/443 連接埠。這不是把 Python 搜尋服務塞入網站的 Cloudflare Worker。

在主機上準備此目錄並執行：

```sh
node init-env.mjs search.example.com
docker compose -f compose.yml config
docker compose -f compose.yml up -d
```

第一個指令產生不同的服務密鑰和存取憑證，寫入只允許本機帳號讀取的 `.env`；檔案已排除版本控制。啟動前請依主機實際網域替換範例。正式使用時將 `SEARXNG_VERSION` 鎖定為實際驗證的標籤或映像 digest，避免日後更新造成非預期變動。

反向代理只允許帶正確 `X-Krate-Search-Key` 的請求。核心與 Valkey 不對外開放連接埠。Caddy 會取得 HTTPS 憑證；外部沒有存取憑證時回傳 404。

在網站的伺服器環境設定：

- `SEARXNG_URL`：`https://你的搜尋網域/`
- `SEARXNG_ACCESS_TOKEN`：與主機 `.env` 的同名值一致，設為伺服器密鑰。

網站會先對已設定的自架服務發送 POST 表單查詢，使用 JSON 結果；服務無法使用時改讀既有公開搜尋頁。只有當前問題與必要的搜尋接續文字會傳送，沒有聊天全文或製作器資料。

連接後必須以真實查詢確認：服務可存取、JSON 格式有結果、來源網址有效、關閉自架服務後備援仍可用。切勿把模擬結果當成正式服務驗收。

參考官方文件：

- https://docs.searxng.org/admin/installation-docker.html
- https://docs.searxng.org/dev/search_api.html
- https://docs.searxng.org/admin/settings/settings_server.html
