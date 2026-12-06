# AGENTS.md — 文檔作業守則

適用範圍：`README.md`、`README.zh-CN.md`、`README.zh-TW.md`、`CHANGELOG.md`、`CITATION.cff`、`docs/`、`AGENTS.md` 本身。

本檔是給 AI 代理與協作者看的硬規則。文檔改動出錯的成本比程式高：程式錯會被抓到，文檔錯會被讀者當成事實傳播。

## 一、硬規則

**1. 三語同步，一次到位。**
三份 README 是同一份內容的三種語言。凡屬「事實級」的變更——專案名、副標、作者、單位、聯絡方式、版本號、線上網址、功能清單、後續排程——必須在同一個 commit 內三份都改完。只改一份就提交，視為未完成。

**2. 單一真相源。**
作者與維護者只寫在兩處：頁首署名區、頁尾一句歸屬說明。不得同時在頁首留 Contact 行、頁尾再留 email；聯絡方式統一收斂為「開 GitHub issue」，不在文檔裡鋪信箱。

**3. 禁自我引用。**
任何「衍生自 Acu361」的句子，其連結必須指上游（`https://github.com/elwyn921/acu361` 或 DOI `10.5281/zenodo.24448101`），不得指向本專案自己的 Pages。引用塊的 `howpublished` 同理。

**4. 版本號三處一致。**
README 徽章、`CITATION.cff` 的 `version`、`site/package.json` 的 `version` 必須同值。TW 版內文出現的 `v1.0.x` 與引用塊 `version` 一併對齊。

**5. 站點網址只有一個來源。**
正式網址唯一定義在 `site/src/config.ts` 的 `SITE_URL`；README 只引用它，不得寫入第二個候選網址或「部署後填入」。

**6. 描述必須對得上實作。**
寫進 README 的功能，要能在 `site/src` 找到對應入口；還沒做的功能只能寫在 Roadmap，不得寫進「功能一覽」或副標。措辭寧可保守。

**7. 不留佔位符。**
`〔部署後填入〕`、`TODO`、`TBD`、`xxx`、`<待補>` 一律不得進 `main`。未定事項寫進 Roadmap 或 issue，不留在正文。

**8. 不在公開排程寫他人姓名。**
門派老師姓名只可出現在「資料分層」說明或引用文獻；不得寫入 Roadmap 的承諾列。公開頁面的一句「將收錄某某的方」就是對外承諾。

**9. 刪表格列要連帶清理。**
刪一列時，同步檢查：表尾說明段、正文交叉引用、對應語言的另外兩份、以及 `docs/` 中重複描述。

**10. 推送後必須遠端核對。**
用 GitHub Contents API 取回原文核對：

```bash
curl -H "Authorization: token $TOKEN" -H "Accept: application/vnd.github.raw" \
  "https://api.github.com/repos/bengdex/acu-nexus/contents/README.md?ref=main"
```

`raw.githubusercontent.com` 有約 5 分鐘 CDN 快取，會顯示舊版，不可作為驗收依據。

## 二、流程

1. 動手前先跑 `python3 scripts/check_docs.py`，記下既有問題，避免把舊錯當新錯。
2. 改完再跑一次，全綠才 commit。
3. commit message 用 `docs(<範圍>): <一句中文>`。
4. push 後跑 `python3 scripts/check_docs.py --remote`（需 `GITHUB_TOKEN`）確認遠端一致。

## 三、自查清單（每次交付前逐項過）

- [ ] 三份 README 的 H1 與副標一致、且不含舊名 `Acu361` 當作專案名
- [ ] 頁首署名、頁尾歸屬是同一組名稱，無第二處聯絡方式
- [ ] 三份 nav 列的連結數量一致（語言互鏈除外）
- [ ] 所有 `docs/figures/*`、`data/*`、`LICENSE*` 路徑檔存在
- [ ] 所有 `#anchor` 在檔內有對應標題
- [ ] 版本號三處同值
- [ ] 「衍生自 Acu361」的連結指上游而非自己的 Pages
- [ ] Roadmap 三份列數、版本號集合一致，且不含個人姓名
- [ ] 無佔位符、無空連結、無殘留 email
- [ ] 遠端 API 核對過，不是看 raw CDN

## 四、既有決策（不要重新推翻）

- 公開層 `prescriptions.public.json` 進 repo；私人層 `prescriptions.local.json` 進 `.gitignore`，永不進構建與部署。
- 董氏針方只做「匯入支援」，不隨附內容（V6）。
- 站點公開、`robots.txt` 允許抓取；是否加 `noindex` 未定。
- 內建範本唯讀由資料層判定（`origin: 'builtin'`），UI 灰化只是提示，不是保護本身。
- 標註文件版本 3（鍵 `acu-nexus.annotations.v3`）；v2／v1 舊鍵只讀保留，升級時不刪。
- 批量匯入只建一側（側別 B → 左側），對側由「生成對側」或「補齊全部對側」補；正中線與 M 側不鏡像。
- 部署走 GitHub Pages（Actions workflow），暫不引入 Cloudflare。

## 五、測試

```bash
cd site && npx tsc --noEmit && npm run build       # 型別與建置
cd .. && node tests/run.mjs                        # 單元測試（repo 內 tests/test_*.ts）
cd site && node node_modules/vite/bin/vite.js preview --port 4173 --host 127.0.0.1 &
cd .. && node tests/e2e/v2-lineage.mjs             # 無頭 E2E：匯入→鏡像→匯出→覆寫→還原
```

無頭 E2E 需 `chromium`（`/usr/local/bin/chromium`）與 `site/node_modules/playwright-core`；以 `E2E_BASE` 指定其他位址。
