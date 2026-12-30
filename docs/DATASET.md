# 資料集說明（DATASET）

本站所有內容都是靜態 JSON，放在 `data/`，由前端直接抓取；沒有後端、沒有資料庫。
本文件說明每個檔案的來歷、欄位與座標系，方便日後接手或引用時判斷「哪些能信、哪些不能」。

## 一、檔案總覽

| 檔案 | 內容 | 規模 | 來歷 |
| --- | --- | --- | --- |
| `points.json` | 361 個 WHO 標準經穴在模型皮膚上的落點 | 361 穴／670 點（309 個雙側穴 × 2 ＋ 52 個正中穴） | 上游 Acu361 資料集 v1.0.1 |
| `extra-points.json` | 教材所列經外奇穴（含穴組與區域） | 41 條目／153 點／2 個區域 | 本專案標註，來源為《針灸學》第五版 |
| `rx-textbook.v1.json` | 教材常見針方 | 195 方／38 病／6 科 | 本專案整理，來源同上 |
| `point-locations.v1.json` | 361 穴體表定位句 | 361 條／14 經 | 使用者提供之《傳統經穴與定位》整理稿，依《針灸學》第五版第 3 章（紙本 31–109）與 GB/T 12346—2021 校訂 |
| `rx-notes.v1.json` | 教材兼症與其他療法 | 中風 8 條兼症 | 本專案整理，來源同上（紙本 206–208） |
| `textbook-toc.v1.json` | 教材目錄索引 | 12 章／3 速查組／30 病頁碼 | 本專案整理，目錄紙本 13–23 頁 |
| `rx-textbook.v1.csv` | 上表的人工校對版 | 同上 | 供逐列核對 |
| `indications.json` | 穴位主治（受控術語） | 依穴位碼索引 | 本專案整理 |
| `meridians.json`、`body/`、`manifest.json`、`rulers.json` | 模型、經絡線、骨度分寸尺 | — | 上游 Acu361 |
| `tung.points.v1-2.csv` | 董氏奇穴第一批 | 第一批條目 | 本地私人層，未上線 |
| `tung.points.v3-template.csv` | 董氏第二批（V6）填寫模板 | 空模板，九欄 | 待填 |

## 二、`points.json`（361 穴）

- **授權**：`CC-BY-SA-4.0`（沿用上游）。引用時請保留 `dataset`、`license` 與上游出處。
- **命名**：穴位代碼、361 穴集合與排序依 WHO 西太區《WHO Standard Acupuncture Point Locations in the Western Pacific Region》(2008)。
- **定位方法**：七位針灸師逐穴共識，於 3D 標註工具在皮膚表面取單一點；雙側穴左右對稱，右側由左側鏡像。
- **座標系**（`frame`）：
  - 單位 mm，右手系（glTF 慣例）；
  - `x` 指向身體左側，`y` 向上（`y=0` 在腳底），`z` 為前方（人體面向 `+z`）；
  - `x=0` 為正中矢狀面（Z-Anatomy 原始原點）。
- **點位欄位**：`id`（如 `LI4_L`）、`code`、`side`（L／R／M）、`meridian`、`index`、`name_zh`、`name_pinyin`、`pos`（`[x,y,z]`）、`nearest_bone`（最近骨）、`bone_distance_mm`。

## 三、`extra-points.json`（經外奇穴）

- **來源**：《針灸學》新世紀第五版（梁繁榮、王華主編，中國中醫藥出版社 2021）第三章第十五節，紙本 114–122 頁（掃描 PDF 139–147）。
- **定位性質**：讀書與 3D 分區用的**概略位置**，不是臨床下針定位；`ind` 為教材傳統用途摘述，不代表療效。
- **結構**：
  - `items[]`：`num`、`name`、`code`（如 `EX-HN3`）、`kind`（`one` 單點／`group` 穴組）、`part`（部位）、`fen`（骨度分寸）、`ind`（主治）、`page`、`members[]`（`label`、`side`、`pos`）。
  - 穴組（如四神聰四點、腕順三點）以 `members` 多點表示，`label` 記「前／後／左／右」等。
  - 區域型（無固定單點者）以 `area` 表示：三角灸為 `polygon`（多邊形），夾脊為 `band`（沿脊柱的帶狀區，寬 24 mm）；兩者可 hover 提亮、點擊聚焦。
  - `blocks`：`back`、`chest_abdomen`、`head_neck`、`lower_limb`、`upper_limb`，供分塊導航與分批標註用。
- **命名慣例**：`name` 存繁體；站內顯示時簡體模式折回簡體、繁中模式保留繁體。`安眠` 教材未給碼，`code` 留空。

## 四、`rx-textbook.v1.json`（教材針方）

- **來源**：《針灸學》第五版下篇針灸治療。方為教材照錄，**未收刺法深度與操作處置**，不作臨床針刺指引。
- **欄位**：`id`（`RX-TB-001`…）、`section`（科別）、`disease`（病名）、`pattern`（證型）、`main[]`、`adjunct[]`（穴名）、`modify_raw`（加減原文）、`modify_points[]`（加減涉及的穴名，人工整理）、`page_print`／`page_pdf`（紙本／掃描頁碼）、`tiers`、`flags`。
- **阿是穴**：無固定位置，已自方表剔除；原方含阿是穴者記在 `flags`（8 方，其中 2 方主穴因此為空）。
- **前端生成物**：`site/src/ui/rx-textbook.ts` 由 `scripts/build_rx_static.py` 自本檔產生，**請勿手改**。生成時穴名→穴碼（`points.json`）、奇穴碼（`extra-points.json`），查不到即中止，避免靜默漏穴。
- **加減切分**：前端 `site/src/ui/rx-modify.ts` 在執行時把 `modify_raw` 切成人名段＋穴位段，穴位段做成可點標籤；不另外維護一份加減穴清單。

## 五、`point-locations.v1.json`（361 穴定位句）

- **用途**：複習卡「穴名→定位句」一題的解方句，也是站內定位文字的單一來源。
- **欄位**：`code`（穴碼）、`name`（穴名，簡體，與 `points.json` 一致）、`mer`（經脈碼）、`loc`（體表定位句，以「在」起句、以「。」收）；若原整理稿用字與站內不同，另存 `name_docx`（如 譩譆）。
- **範圍**：僅 WHO 361 穴；印堂歸經外奇穴、阿是穴無固定位置，皆不列入。
- **不含**：刺法深度、角度、留針時間與主治——本檔只回答「這個穴在體表的哪裡」，不作下針指引。
- **前端生成物**：`site/src/ui/point-loc.ts` 由 `scripts/build_loc_static.py` 自本檔產生，**請勿手改**；顯示時才轉繁中，資料層只有一份簡體。
- **驗收**：`tests/test_point_loc.ts` 逐碼對齊 `points.json`、核對十四經 11/20/45/21/9/19/67/27/9/23/44/14/24/28 的分佈與句型。

## 六、不使用與未上線的資料

| 資料 | 狀態 | 原因 |
| --- | --- | --- |
| 董氏奇穴第一批 `tung.points.v1-2.csv` | 本地私人層，未進線上資料 | 流派資料的授權與界線另議 |
| 董氏 V6（2D 標註） | 待用戶提供打包 | 以 2D 節省標註工時，屆時只放外部連結 |
| 倪海厦方／針方（V5） | 未收 | 來源為倪海厦老師的公開教學內容，多出自人紀課程；站內只作「方組成＋出處」的研讀對照摘錄，不重製課件原文、不轉載講稿，也不作臨床指引 |
| 阿是穴 | 已剔除 | 無固定位置 |

## 七、重建與驗收

```bash
# 1. 由教材 JSON 重生前端靜態表（改過 data/rx-textbook.v1.json 後必跑）
python3 scripts/build_rx_static.py

# 2. 單元測試（含加減切分、聚焦距離、繁簡轉換）
node tests/run.mjs

# 3. 型別與文檔一致性
cd site && npx tsc --noEmit && cd ..
python3 scripts/check_docs.py

# 4. 繁中殘留掃描（需先 npm run build 並起 preview）
node scripts/verify-hant.mjs http://127.0.0.1:4173/

# 5. 資料檔健檢（points / extra-points / rx 三檔互相引用，有問題退出碼 1）
python3 scripts/check_data.py
```

第 2、3、5 步同時跑在 GitHub Actions 的 Pages 工作流裡（`.github/workflows/pages.yml`），任何一步失敗就不會發佈。

## 八、引用與界線

- 模型與 361 穴落點：上游 Acu361（Z-Anatomy 男性立姿體，CC-BY-SA-4.0）。本站為衍生作品，沿用同一授權。
- 教材內容（奇穴、針方）：版權屬原書作者與出版社，本站僅作個人讀書與教學對照的摘錄，不提供下載版教材。
- 倪海厦方（V5）來源為公開教學內容（多出自人紀課程），僅摘錄方組成與出處，不重製課件、講稿或影音。
- 全站定位僅供讀書、複習與 3D 分區理解；**不構成診斷、處方或下針指引**。
