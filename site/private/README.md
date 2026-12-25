# 私有針方（本機專用）

這個目錄不進版本庫，裡面的方也不會被打包進公開站。

- `tcm-rx.local.ts`：本機私有針方資料，匯出 `PRIVATE_RX`。檔案不存在時，「新中醫針方」這一節在本地版也不顯示。
- 公開版由 `npm run build`（CI／GitHub Pages）產生，永遠不含此目錄內容。
- 本地版由 `npm run build:local` 產生，會把此目錄的方打進 bundle，只在你自己的機器上看。
- 本目錄的 `.gitignore` 已排除內容檔，換機要自己帶。
