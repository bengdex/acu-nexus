# 繁中（zh-Hant）自檢流程

目的：介面切到「繁」時不得出現簡體字。每次新增按鈕、新功能、新文案，都要當場驗一次，
不要等到人肉走查才發現；出錯時也能立刻知道是哪一個功能帶進來的。

## 三條硬規則

1. **開發前先留快照**：動新功能之前先打一個標籤，出事可以回頭 diff。
   ```bash
   git tag -a snap-$(date +%Y%m%d)-<功能>-pre -m "開發前快照：<功能>"
   ```
2. **新文案先過字串自檢**：新增的 `zh` 字串一律走 `checkHantText()`，或直接跑單元測試
   `node tests/run.mjs hant`（含「字表冪等」「繁中字表無殘留簡體」「靜態頁文案可完整轉繁」）。
3. **功能完成後跑區域自檢**：把新功能落在版面的那幾格登記進 `scripts/hant-regions.json`，
   再跑 `node scripts/hant_audit.mjs --regions`；逐格裁圖存證，並只在該格 DOM 內找漏字。

## 兩種自檢方式的差別

| 方式 | 入口 | 檢查對象 | 什麼時候用 |
|---|---|---|---|
| 字串級 | `checkHantText(s)` / `node tests/run.mjs hant` | 單一新文案是否全繁 | 寫字串的當下、commit 前 |
| 版面級 | `window.acu361.auditHant(選擇器)` / `scripts/hant_audit.mjs --regions` | 該区域內看得見的文字與屬性（title、placeholder、aria-label、alt） | 新按鈕／新面板接上去之後 |

版面級的做法：先算該功能在版面佔的方框（文件座標），用整頁截圖裁出那一格存成 PNG，
再只掃那一格的 DOM 文字。截圖是存證，判定仍以 DOM 文字為準（避免 OCR 誤判）；
兩者對應同一格，所以「哪一格漏字」可以直接看圖複核。

## 按「繁」鍵當場自檢

切到繁中時，前端會自動跑一次全畫面掃描，主控台若有問題會印：

```
[zh-Hant] 殘留簡體 { leaks: [{ text: 'btn@title｜…', simp: ['汇'] }], checked: 590 }
```

也可以在 Console 手動指定範圍：

```js
acu361.auditHant('#panel .anno-sec')   // 只查標註面板
acu361.auditHant()                     // 全畫面
```

使用者自己輸入的內容（input/textarea 的值、標註列表的穴名）不列入漏字，這是預期行為。

## 字表維護

字表不是手寫的小表，而是由 OpenCC 開放字表產生，歧義字取本專案語境的人工決策：

```bash
python3 scripts/gen_han_convert.py   # 產生 site/src/ui/han-convert-data.ts
```

- 想改某個字的繁簡選擇 → 改 `scripts/gen_han_convert.py` 的 `AMBIG` / `PHRASES`，重跑。
- 發現新漏字 → 先加進 `AMBIG` 或 `PHRASES`，再跑 `node tests/run.mjs hant`，最後跑區域自檢。
- 常見陷阱：歧義字（`为/里/台/干/制/发/复/个`）與詞組（`复制、里面、标注、昆仑、内脏`）必須用詞組處理，
  否則會出現「足三裡」「坐標系」變「坐栈系」這類錯字或漏字。

## 版本快照與自檢紀錄

| 日期 | 版本／標籤 | commit | 內容 | 繁中自檢 |
|---|---|---|---|---|
| 2026-12-09 | `snap-20261209-hant-v2` | `e824bec` | 修復前的既有版本（V2 走查前 8 步） | 全畫面 321 條漏字（未修） |
| 2026-12-09 | 繁中修復 | 見 git log | 字表換成 OpenCC 全表＋歧義決策、靜態頁屬性一起轉、加入兩種自檢 | 全畫面 0、區域 10 格 0（使用者輸入除外） |

每次發版或大功能落地，補一列；這張表就是「哪一步出錯」的對照依據。
