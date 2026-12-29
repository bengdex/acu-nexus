# ACU Nexus

以 3D 人體為底，瀏覽 361 個 WHO 標準經穴，並可標註自己的穴位、透針與參考點。

繁體中文／簡體中文／English 三態　|　MIT（程式）＋ CC BY-SA 4.0（資料）

作者：新中醫團隊　·　2026　·　v1.2.0　|　線上版：<https://bengdex.github.io/acu-nexus/>

## 一、這是什麼

ACU Nexus 是在 Acu361 資料集與七層解剖人體模型之上建立的 3D 穴位瀏覽器與標註工具。它保留原專案的 361 個 WHO 標準經穴座標、14 條經脈走線、27 條骨度分寸與主治資料，加入繁體中文介面與搜尋、特定穴分組、單穴／透針／參考點標註，以及 JSON 匯出與匯入。

目標不是再寫一本穴書，而是提供一個「看位置、記位置、標自己的位置」的底座：你可以在 3D 人體上對照骨骼與肌肉確認位置，把自己的取穴心得標在同一具模型上，再匯出成檔案帶走或與同門交換。

## 二、專案目的

本項目面向中醫愛好者、中醫藥大學相關科系師生、中醫師承與新老專長師生，以及中醫大健康相關從業者。除了傳統經穴之外，提供一個能新增自己門派穴位與針方的工具底座；個人、門派或團體可自行選擇是否公開自己的標註與針方。

原專案僅支援簡體中文與英文。為嘉惠廣大繁體中文中醫學子，第一版新增繁體中文搜尋與繁體中文顯示，具體清單見「本次更新內容」。目前為第一版發布，雖已反覆確認，仍多有疏漏，歡迎指正。

## 三、專案來源

本項目 acu-nexus 衍生自 Acu361 專案（Human Motion & Molecular Health Lab, Department of Statistics, Purdue University；作者 Yuyue Zhang、Timothy G. Reese、Yang He、Michael Zhu），感謝其團隊的工作。

| **項目**   | **說明**                                        |
|------------|-------------------------------------------------|
| 原始專案   | Acu361：361 個 WHO 標準經穴的精確、專家共識定位 |
| 資料集 DOI | 10.5281/zenodo.24448101                         |
| 資料授權   | CC BY-SA 4.0                                    |
| 人體模型   | Z-Anatomy（CC BY-SA 4.0，基於 BodyParts3D）     |
| 本項目定位 | 前端衍生與功能擴充，非原作者官方發行版本        |

本項目不變更原始資料集的內容與命名；資料集仍以 Acu361 為名。

## 四、本次更新內容（相對 Acu361）

| **\#** | **功能**           | **說明**                                                                       |
|--------|--------------------|--------------------------------------------------------------------------------|
| 1      | 繁中搜尋           | 查詢端做繁簡折疊，輸入繁體或簡體都能命中同一個穴                               |
| 2      | 繁中介面           | 英文／簡中／繁中三態，涵蓋穴名、定位、主治與介面文案                           |
| 3      | 特定穴分組         | 五輸、原、絡、郄、背俞、募、八會、下合、八脈交會各自成組；首穴、尾穴分列為兩組 |
| 4      | 標註功能           | 可標註單穴、透針（起點→終點，方向獨立）、參考點（解剖標誌）                    |
| 5      | 匯出／匯入         | 標註可匯出 JSON 備份；匯入支援「附加」與「覆寫」，覆寫前自動備份               |
| 6      | 常見針方           | 內建 9 方，四類篩選，可展開逐穴跳轉                                            |
| 7      | 鄰近穴位           | 依同身寸距離列出鄰近穴，方便比較取穴                                           |
| 8      | 骨度分寸           | 27 條 WHO 骨度分寸；穴位顯示與最近骨標誌的毫米距離及對應寸                     |
| 9      | 除錯方格（開發用） | ?grid=N 疊上格號，回報問題時可只截指定格，座標即格號                           |
| 10     | 部位導航           | 方塊人按身體分區點選，隨機抽該區五穴飛近；正面／背面切換＋一鍵對正              |
| 11     | 門派標記與分色篩選 | 自訂穴可掛一個或多個門派；3D 以分色空心環顯示，面板可按門派篩選，只留該派標註 |
| 12     | 表格批量匯入       | 貼一段表格一次建門派、穴組、穴、代號與主治；依身體分區自動落點                |
| 13     | 對側與重新定位     | 先標一側，校正後生成對側或補齊全部對側；點可在體表重新定位                    |

## 五、快速開始

1.  開啟線上版 <https://bengdex.github.io/acu-nexus/>，無需安裝任何東西。

2.  在左側搜尋框輸入穴碼（LI4）、拼音（Hegu）或中文名（合谷／合谷穴）。

3.  點選穴位，右側 3D 人體會飛到該位置並展開資訊卡；切換左側圖層可看到肌肉、骨骼、神經、血管。

要開始標註：左側面板底部「新增標註」→ 選擇「單穴／參考點／透針」→ 在 3D 人體表面點擊落點。

## 六、功能一覽

| **類別** | **功能**   | **說明**                                       |
|----------|------------|------------------------------------------------|
| 瀏覽     | 穴位搜尋   | 穴碼、拼音、繁簡中文名；支援單碼與名稱模糊比對 |
| 瀏覽     | 3D 人體    | 七層解剖，按層載入；皮膚層優先，其餘點開才下載 |
| 瀏覽     | 經脈走線   | 14 經脈表面線，可依經絡隱藏與聚焦              |
| 瀏覽     | 主治資料   | 每穴症狀清單，繁簡英三態                       |
| 瀏覽     | 特定穴分組 | 11 組，可展開明細、點擊跳穴                    |
| 瀏覽     | 部位導航   | 方塊人點部位，隨機五穴；正面／背面切換、一鍵對正 |
| 瀏覽     | 針方       | 內建 9 方，含透針對；可展開起點與終點          |
| 瀏覽     | 自訂組合   | 自行挑穴成方，存於本機                         |
| 量測     | 骨度分寸   | 27 條分寸段；顯示毫米與寸                      |
| 量測     | 鄰近穴位   | 同身寸半徑內排序                               |
| 標註     | 單穴       | 落點命名，面板列出                             |
| 標註     | 透針       | 起點→終點，方向保留                            |
| 標註     | 參考點     | 以解剖標誌為座標的參考點，可搜尋、可跳轉       |
| 標註     | 匯出／匯入 | JSON 備份；附加或覆寫                          |
| 標註     | 門派       | 自訂穴可掛多個門派；3D 以分色空心環顯示，可按門派篩選 |
| 標註     | 批量匯入   | 貼表格一次建門派、穴組、穴、代號與主治；依分區自動落點 |
| 標註     | 對側與定位 | 先標一側，校正後生成對側或補齊全部對側；點可重新定位 |

## 七、標註與備份

標註只存在你目前這台裝置的瀏覽器裡（localStorage），不上傳伺服器。資料結構如下：

| **欄位** | **內容**                                                 |
|----------|----------------------------------------------------------|
| version  | 標註文件版本（目前 3；舊版 v2／v1 只讀保留，不自動刪）   |
| lineages | 門派：id、名稱、顏色、來源；穴以 `lineages[]` 掛多派      |
| points   | 單穴與參考點：id、名稱、座標、側別、類型（單穴／參考點）、pairId（雙側配對） |
| throughs | 透針：from／to 兩端（含端點標註 id）、起點與終點穴碼     |
| groups   | 穴組（預留給後續版本）                                   |

**雙側標註**：新增單穴時預設勾選「雙側（自動補另一邊）」，落一點後自動在鏡像側補一點，兩點共用同一 pairId；改名、備註、來源會同步，刪除時連帶對側。取消勾選則只標單側；正中線穴位與參考點不適用雙側。

### 匯出

面板底部「匯出 JSON」→ 下載檔名為 acu-nexus-annotations-YYYYMMDD-HHmm.json。建議每次標完一段就匯出一次，當作備份。

### 匯入

「匯入 JSON」→ 選檔 → 驗證格式 → 選擇「附加」或「覆寫」→ 完成。覆寫前系統會先把現有資料寫入備份鍵，誤按也能救回。

- 附加：保留現有標註，把檔案內容併入；同名同位置不去重，同一份檔案連按兩次會出現兩份。

- 覆寫：整份取代現有標註，適合從另一台裝置搬回來。

- 跨裝置：先匯出檔案，到另一台再匯入（附加或覆寫皆可）。

## 八、隱私

- 本站不收集個人資料，不需註冊、無帳號、無登入。

- 標註、自訂組合與介面偏好只存在你的瀏覽器本機儲存空間。

- 唯一會離開裝置的，是你主動按下「匯出 JSON」的那個檔案。

- 使用公開線上版時，託管平台（GitHub Pages／Cloudflare）可能記錄一般訪問日誌，本站不額外埋設分析工具。

## 九、限制與已知問題

- 定位資料是「最近骨標誌＋毫米距離」，不是傳統「腕橫紋上二寸」式的取穴口訣；兩者可互相對照，但本站不提供後者。

- 標註匯入的附加模式不去重；重複偵測（同名同側且距離極近）列在待辦，尚未實作。

- 透針方向視為臨床資訊：A 透 B 與 B 透 A 是兩條獨立標註，不合併。

- 人體模型共約 12 MB，分層按需載入；首次開啟約需下載 2–2.5 MB，網路慢時請稍候。

- 中國大陸訪問 GitHub Pages 可能不穩（無 CDN 加速）；目前尚無鏡像站，必要時可自行 clone 後本機執行。

- 本版是前端展示與標註工具，不含病歷、處方、療效記錄等臨床系統功能。

## 十、用 Agent 自動安裝

把下面整段貼給你的 AI Agent（Claude Code、Codex、Cursor 等），它會完成複製、建置與本機預覽，並回報結果：

> 請在目前機器上安裝 ACU Nexus 站點，完成後回報結果。  
>   
> 1) git clone https://github.com/bengdex/acu-nexus.git  
> 2) cd acu-nexus/site  
> 3) npm install  
> 4) npm run build  
> 5) npm run preview -- --port 4173 --host 127.0.0.1  
> 6) 確認 http://127.0.0.1:4173/ 回 200，並列出 dist/index.html 的 \<title\>  
>   
> 限制：不要修改 data/ 與 schema/ 目錄；不要提交 site/package-lock.json 的變更；  
> 若失敗，回報第一個錯誤訊息、作業系統與 Node 版本，不要重試超過兩次。

Linux 或 macOS 也可直接跑 repo 根目錄的 install_acu_nexus.sh：

> bash install_acu_nexus.sh \# 預設安裝到 ~/acu-nexus  
> bash install_acu_nexus.sh /opt/acu \# 指定目錄

## 十一、線上網址

線上版：<https://bengdex.github.io/acu-nexus/>（GitHub Pages，隨 `main` 分支自動建置部署）

原始碼：<https://github.com/bengdex/acu-nexus>

說明：目前只有這一個正式網址。若日後中國大陸訪問不穩而加設鏡像（Cloudflare Pages 等），會在此處並列，讀者自行選較快的一個。

## 十二、後續目標

| **優先** | **項目**         | **說明**                                                                 |
|----------|------------------|--------------------------------------------------------------------------|
| V2       | 門派功能         | 可新增非傳統經穴的自家穴道，並標記門派歸屬（可掛多派）；支援表格批量匯入、對側補齊與重新定位；內建範本唯讀、個人自建可編輯。V2 版已發布。 |
| V3       | 常見非標準經穴標註 | 教材奇穴全量 40 條、153 點（含夾脊 C2–L5 46 點、八邪、十宣、四縫、八風各組），加區域標註（夾脊縱帶、三角灸三角）與組名搜尋。已發布。 |
| V4       | 教科書常見病針方 | 教材 195 方（第七章內科整章已收），按病分組，含主穴、配穴與加減原文。已發布，穴→方反查同步上線；標註跳轉改為按部位自適應取景，區域標註可點選聚焦；加減原文中的穴名可直接點開，每方提供一鍵複製，方可按星號收藏進「常用方」，再一鍵連加減穴一起亮，每一方都有可直接分享的深連結（`#rx=RX-TB-018`）；資料與文檔在每次部署前由 CI 把關。中風組末另有兼症配穴列（8 條兼症＋頭針／電針等療法與安全提示），並新增「教材目錄」可查紙本頁、經名可隔離該經、有方的病可一鍵跳方組；第七章內科 208–244 頁整章（眩暈至瘧疾、八個附節）亦已入站，內科 30 病全數可跳。V5 收入倪海廈課上 11 例針方，獨立一區，同樣可跳穴、可隔離、可複製、可深連結。 |
| V5       | 倪海廈針方       | 掛門派標籤，逐方核對來源                                                 |
| V6       | 董氏奇穴         | 常用奇穴單點標註，再做穴組（如腕順一／二／三）                           |
| V7       | 董氏針方匯入     | 有穴位就能標方，所以站內支援匯入董氏針方；只給格式與標註能力，不隨附方內容 |
| V9+      | 記憶卡匯出       | 先特定穴，再完整 361 穴，可匯出 Anki 牌組                                |
| V12+     | 題庫與每日推卡   | 網站內建複習佇列，卡片與題目的穴位可連回 3D 定位                         |

界線在內容，不在平台。穴位位置與穴組名稱是事實，可以公開；老師對主治的原話表述、病案、講義、截圖、影片是表達，不能複製。屬於某門派的針方只放本地私人層（`prescriptions.local.json`，.gitignore），不進建置、不進部署。是否收錄特定門派的方，另行討論，等來源與授權清楚再定。版本順序、分批與額度估算詳見《網站版本更新 v2》文件。

### 資料分層：私人層與公開層

教科書常見病針方與倪海廈針方可以上公開層，但只放你自己重寫的摘要（方名、穴碼、一句主治、書名版次或來源類型），不貼原文段落、病案與圖片。林正泰、劉紅雲與其他課程、門派自建的方，先只留私人層，等來源與授權清楚再談。

| **檔案** | **進 repo** | **放什麼** | **誰看得到** |
|---|---|---|---|
| prescriptions.local.json | 否（.gitignore） | 課程方、門派自建方、其他個人整理 | 只有你 |
| prescriptions.public.json | 是 | 教科書與倪海廈方：方名、穴碼、自寫主治、來源類型 | 所有人 |
| cards.json／題庫 JSON | 是（僅公開層） | 公開層生成的卡片與題目 | 所有人 |

建置時只打包 public 一份，私人層靠「匯出／匯入 JSON」在本機之間搬。公開層每方記 source_type（textbook／public-video／book／paper）與 reviewed 日期；教科書標書名、版次、頁碼，倪海廈標「依公開講稿整理，非官方發行」。

## 十三、問題回報

請在 repo 開 issue，並附上以下資訊，可大幅縮短處理時間：

- 作業系統、瀏覽器與版本（例如 Windows 11／Chrome 131）。

- 重現步驟：點了哪裡、預期看到什麼、實際看到什麼。

- 視覺問題請附格號：網址加 ?grid=4，畫面會疊上 4×4 格號，回報「第 3 列第 2 格」即可，不必整頁截圖。

- 涉及標註資料時，附上匯出的 JSON（請先確認不含個人隱私內容）。

### 流派資料與穴位來源建議

站上針方只收公開可查證的資料。若你手上有更完整的來源，歡迎在 repo 開 issue，標題寫「資料建議：〈流派或方名〉」。請盡量附上以下四項，缺項會延後處理：

- 流派或作者（例如董氏奇穴、倪海廈、某位老師）。
- 來源連結：公開影片、文章、書目頁碼或論文 DOI，並註明取得日期。
- 穴位組成：方名與取穴（含左右側、透針方向若有）。
- 是否可公開：可否轉載、是否需標註出處或需作者同意。

收案門檻：兩個獨立公開來源，或一份一手出版品且可指明頁碼。通過者會標上提供者與來源；查不到來源的暫不收，但會留在 issue 供他人補證。

## 十四、引用本工具

兩條引用（ACU Nexus 軟體、衍生來源 Acu361 資料集，DOI [10.5281/zenodo.24448101](https://doi.org/10.5281/zenodo.24448101)）都收在 [`CITATION.cff`](CITATION.cff)，GitHub 的「Cite this repository」按鈕直接輸出 BibTeX、APA 與純文字。

座標、經脈線、骨度分寸與人體模型的再利用依原始授權辦理，完整署名見第十六節「授權」。

## 十五、參考資料

本項目使用的資料、模型與標準，來源如下。凡引用本站內容，請一併引用對應原始來源。

### 15.1 穴位標準與穴位資料

- World Health Organization, Regional Office for the Western Pacific. WHO Standard Acupuncture Point Locations in the Western Pacific Region. Manila: WHO, 2008.（361 穴碼、穴位順序與命名依據）

- Zhang Y, Reese TG, He Y, Zhu M. Acu361: precise, expert-consensus locations of the 361 WHO standard acupoints. 2026. DOI: 10.5281/zenodo.24448101. 授權 CC BY-SA 4.0（本站穴位座標、經脈走線、骨度分寸來源）

- WHO 2008 表 6「Proportional Bone (Skeletal) Measurements」，pp. 12–13.（27 條骨度分寸段之寸數依據）

### 15.2 主治資料

- AcuAtlas 361-Point Acupuncture Atlas Dataset. https://acupointatlas.com/atlas/ . 授權 CC BY 4.0。

本站主治資料為上述資料集的改作：英文症狀經離線翻譯為簡體中文受控術語後，再由系統轉為繁體顯示，欄位與結構依本站需要調整。

### 15.3 人體解剖模型

- Z-Anatomy — The libre 3D atlas of anatomy. Gauthier Kervyn（設計、3D、解剖）、Marcin Zielinski（Python 腳本）與貢獻者。https://github.com/Z-Anatomy/Models-of-human-anatomy 。授權 CC BY-SA 4.0。

- BodyParts3D — The Database Center for Life Science. 原始模型 Kousaku Okubo。https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html 。授權 CC BY-SA 2.1 Japan。

- Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Research 37 (Database issue): D782–D785, 2009. doi:10.1093/nar/gkn613

### 15.4 軟體與工具

- three.js — 3D 渲染（MIT）。

- gltfpack / meshoptimizer — GLB 幾何壓縮（MIT），把原始 60 MB 模型壓到約 12 MB。

- Vite — 建置工具（MIT）。

### 15.5 本項目

- ACU Nexus（acu-nexus），新中醫團隊，2026，v1.2.0。https://github.com/bengdex/acu-nexus 。程式 MIT、本站新增內容 CC BY-SA 4.0。引用格式見第十四節。


## 十六、授權

| **範圍**                                | **授權**     | **檔案**           |
|-----------------------------------------|--------------|--------------------|
| 程式碼                                  | MIT          | LICENSE-CODE       |
| 穴位資料、經脈線、骨度分寸              | CC BY-SA 4.0 | LICENSE            |
| 人體模型（Z-Anatomy，基於 BodyParts3D） | CC BY-SA 4.0 | 見 ATTRIBUTIONS.md |

轉載或改作時請保留署名，並以相同授權釋出衍生內容；商業使用前請先確認原始資料集與模型授權條款。

## 十七、免責聲明

- **非醫療建議。** 本站為學習與研究用的解剖定位參考，不構成診斷、治療或處方建議，也不取代臨床訓練與醫師判斷。

- **座標非真人解剖。** 所有位置皆記錄在公開授權的解剖模型表面，為專家共識的理想化座標，個體身形差異會導致實際位置偏移。

- **個人標註不代表機構。** 使用者自行新增的標註、穴組與針方屬個人判斷，未經專家或原作者核對，不代表 Purdue University、Acu361 團隊或任何機構之意見。

- **施針風險自負。** 針刺具侵入性風險；任何依本站資訊進行的臨床操作，其安全與後果由操作者自行負責。

- **資料依原授權提供，不另作擔保。** 原始資料與模型依 CC BY-SA 4.0 提供，本站不保證其完整性、即時性或適用於特定用途。

## 十八、English summary

ACU Nexus is a 3D explorer and annotation tool for the 361 WHO standard acupoints, built on the Acu361 dataset and its seven-layer anatomical body. It adds a three-language interface (English, Simplified and Traditional Chinese) with search, specific-point groupings, point / through-needle / reference-point annotation, and JSON export and import (append or overwrite).

Annotations stay in your browser; nothing is uploaded. Data are CC BY-SA 4.0, code is MIT. Derived from Acu361 (DOI 10.5281/zenodo.24448101); not an official release of the original authors. This is not medical advice: locations are consensus coordinates on an open anatomical model, not individual anatomy.

## 十九、翻譯與其他語言

本站文本以 CC BY-SA 4.0 授權，歡迎翻譯成其他語言並提交 PR。把下列提示詞連同 `README.zh-TW.md` 全文交給你的 AI，可避免術語走鐘。

```text
請把這份繁體中文 README 翻譯成 {目標語言}，遵守以下規則：
1. 穴名保留「WHO 羅馬拼音 + 穴碼」（Shaoshang (LU11)），不得意譯或加連字號。
2. 「吋」一律譯 proportional cun，不得譯 inch；骨度分寸保留數字。
3. 章節編號（一…十九）與表格欄位順序不得變動。
4. 程式碼、檔名、localStorage 鍵名、DOI、URL 原樣保留，不翻譯。
5. 用語改為目標語言慣用（標註→annotation、匯出→export），不得改變原意。
6. 開頭保留「作者：新中醫團隊 2026 v1.2.0」與 CC BY-SA 4.0 聲明。
```

目前由作者維護的是繁體中文版；簡體版由繁體版轉換，術語對照沿用同一份字表，內容一致。完整英文版待功能定稿後發布。

### English

The text of this project is licensed under CC BY-SA 4.0. Translations into other languages are welcome as pull requests. To keep terminology consistent, give the following prompt together with the full `README.zh-TW.md` to your AI.

```text
Translate this Traditional Chinese README into {target language}. Follow these rules:
1. Keep acupoint names as "WHO pinyin + point code", e.g. Shaoshang (LU11).
   Never translate them literally and never add a hyphen.
2. Render 吋 as "proportional cun", never as "inch". Keep the cun numbers as-is.
3. Do not change section numbering (一…十九) or column order in any table.
4. Leave code blocks, filenames, localStorage keys, DOIs and URLs untranslated.
5. Use the target language's normal phrasing (標註 → annotation, 匯出 → export)
   without changing the meaning.
6. Keep the author line "新中醫團隊 · 2026 · v1.2.0" and the CC BY-SA 4.0 notice.
```

The Traditional Chinese edition is maintained by the author. The Simplified Chinese edition is converted from it and shares the same terminology table. A full English edition will follow once the feature set is frozen.
