# 董氏奇穴 2D 圖集（站內獨立頁）

## 這是什麼

`site/public/dongshi/index.html` 是一冊可搜尋的董氏奇穴 2D 圖集，由使用者的師承素材封裝而成（原始封裝：`dongshi-2d-review` skill V1.0，2026-12-29），隨站点一起部署在 `https://bengdex.github.io/acu-nexus/dongshi/`。

- 規模：9 個工作分區、17 個圖稿面向、94 張原版圖卡（84 不同穴組）、57 張單穴補充卡；161 個搜尋入口（去重後）。
- 功能：按穴名／穴組／部位搜尋，原版與單穴圖切換，每張卡有獨立深連結（`#main:<id>`、`#single:<id>`）。
- 形態：單檔 HTML、圖像以 base64 內嵌、無外部依賴、無網路請求；`noindex,nofollow` 已寫在頁內。

## 為什麼不進 3D、不進 data/

董氏奇穴是門派奇穴，不屬 WHO 361 穴，也不在 `data/points.json` 的座標體系裡。站上把它做成獨立 2D 圖集而不是人體上的又一層：3D 層只承載 361 穴共識定位，圖集承載師承原圖，兩者互不污染。

## 維護

- **來源**：版本與封裝驗收記在 skill 包的 `SKILL.md`、`references/qa-*.md`、`references/source-audit.json`；本檔只負責站內那一份。
- **完整性**：`site/public/dongshi/index.html` 的 SHA-256 為
  `6054c515042455202c67e1fbd460c637a99b30e3346c3fbdf909aff358ba9a1d`。
  skill 的 `scripts/lookup.cjs` 會比對這個值；換版時務必同時更新此處與 skill 包，避免搜尋結果與頁面不同步。
- **更新流程**：收到新封裝 → 覆蓋 `site/public/dongshi/index.html` → `cd site && npm run build` → 起 preview 打開 `/dongshi/` 實跑一次搜尋與深連結 → 提交。不要手改該檔內容（改了 SHA 就對不上）。
- **不要**把它拆成 `index.html` + 圖片檔：單檔自包含是它能離線使用與整包搬移的前提。

## 界線

- 頁面內是來源照片（師承素材），**只作讀書與複習**，不是下針指引，也不替代 3D 穴位層的共識定位。
- 頁面自己寫明「請勿公開轉載圖集」：站點與頁面都帶 `noindex`，對外不宣傳、不當成公開圖庫使用。
- 原圖未列、主治未核者不推測；查不到就說未收錄。
