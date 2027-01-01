# Changelog

## 1.24.0 (2027-01-01)

- **The 77 formulas of the first web batch are in, on their own layer.** `data/rx-web.v1.json` holds them row for row from the owner's 《常見病針方-第一批.docx》 — 20 diseases, 77 pattern-level formulas, wording copied and not rewritten. Their sources split cleanly: five consumer-health articles (four 醫學教育網, one 岳陽醫院) and one clinical guideline. The site shows them in a separate 網絡科普方 section under the textbook prescriptions, each formula carrying a 網絡科普 / 診療指南 badge and its source line, so a popular article is never read as if it were the textbook.
- **Every point name resolves to the site's own table.** 361-point names come back as codes, the six extra groups used here (太陽 ×7, 印堂 ×3, 安眠 ×5, 外勞宮 ×2, 十七椎 ×4, 夾脊 ×3) come back as 奇穴 codes and stay clickable, and 阿是穴 appears in 18 formulas as text only — it has no fixed position, so it is never given a coordinate. Names are the site's canonical ones, not a re-transcription of the docx.
- **Cards follow the same split.** The card file grows to 1,569: 77 → points and 75 → adjunct points for the web layer, tagged 網絡科普 or 診療指南 and carrying the source string, while textbook cards keep their own kinds and never take a 網絡科普 tag. A reader importing the TSV into Anki can filter the two layers apart.
- **No needling detail, and the guideline stays a guideline.** The docx records no depths or angles, so none are added; notes such as 「中經絡；疑似急性中風須立即急診」 are kept verbatim.
- Tests: `test_rx_web.ts` (new) pins 77/20, six sources split 5 + 1, unique ids, every point carrying a code, 18 阿是 formulas, point names identical to `points.json` / `extra-points.json`, and the generated site table staying in step with the data file; `test_cards.ts` adds the web/textbook split. 29 test files, all green.

## 1.23.0 (2026-12-31)

- **The formula panel now opens the Tung atlas.** A button at the top of the 針方 section leads to `/dongshi/` in a new tab, so reading a textbook formula and checking the Tung group it resembles is one click, not a hunt through the header. The atlas page itself is untouched — its own lookup tool validates a SHA-256 of that file, so adding a link inside it would have broken the search it ships with. No point-by-point cross-linking: the four names the two systems share (三间, 光明, 天宗, 通天) mean different points in each, so matching on the name would have produced four wrong links instead of none.
- **All study cards now come out of one generated file.** `data/cards.v1.json` holds 1,417 cards in seven shapes — 361 point → channel, 361 point → location, and the 41 extra points as location / indications / part, plus 189 formula → points, 185 formula → adjunct points, 33 formula → modifications, 14 倪師 formula branches, and the Tung atlas as 94 group → region and 57 single-point cards. Every field is derived by `scripts/build_cards.py` from files already in the repository (`points.json`, `point-locations.v1.json`, `extra-points.json`, `rx-textbook.v1.json`, `ni-formulas.v1.json`, and the atlas page's own embedded dataset); nothing is hand-written, and each card carries its `ref` back into the site.
- **The review panel exports those cards, not just the ten on screen.** `Export cards` writes the whole 1,417-row TSV (`front / back / tags`, one row per card) that Anki and Obsidian import directly, and `Export JSON` writes the same file for scripts. Both read `data/cards.v1.json`; if that fetch fails the old behaviour stays as the fallback, so the button never goes dead offline.
- **A day now has one deck, and it comes back the same.** `dailyDeck` takes up to 30 due cards (smallest box first, then earliest due) plus up to 10 never-seen cards shuffled with a seed from the date, and the ids are saved with the day's counter — reopening the site later the same day resumes the same deck instead of reshuffling a new one. Wrong-answer and weak-card buttons keep their own ten-card pools.
- Tests: `test_cards.ts` (new) checks the card file's shape — unique ids, no empty faces, no channel codes on the question side, 361/361 and 41/41/41 and 94/57 counts, and that every Tung deep link resolves to an id that exists in the atlas; `test_daily_deck.ts` (new) pins the 30 + 10 caps, the due-first order, the same-day repeat, the cross-day reshuffle and the pruning of ids that left the pool; `test_dongshi_link.ts` (new) pins the entry link, the atlas page's deep-link support and its noindex. 28 test files, all green.

## 1.22.0 (2026-12-30)

- **Every extra point now carries its textbook location sentence.** The owner's own sorting sheet 《針灸學｜常見非傳統經絡奇穴》 (40 rows, section 15 of chapter 3) was already in hand; the gap was that the site only stored coordinates, indications and pages, so tapping a 太陽 or 夾脊 on the body showed no position. `data/extra-points.json` gains `loc` and `partLabel` on all 41 entries and the annotation card shows the sentence above the note field. Nothing was re-written: the file's wording is the sheet's.
- **印堂 is added as its own extra point, not folded into 督脈.** Code EX-HN3, one midline member, sentence 「在額部，兩眉頭之間的中點。」 with GB/T 12346—2021 named as the source; the coordinates are the existing landing point. The sheet did not cover it, so the national standard does, and the two systems stay separate as before.
- **Eighth review kind: extra point → rough location.** 41 cards, elicited exactly like the 361 point → location cards: distractors come from the same region (head/neck, chest/abdomen, back, upper limb, lower limb) first, borrowing elsewhere only when a region cannot supply three. Pool: 361 + 361 + 41 + 41 + 41 + 195 + 157 + 22 = 1219 cards, eight kinds.
- **Adjunct questions now rotate three difficulty tiers by day.** Easy draws distractors from the whole pool (the old behaviour); medium guarantees at least one same-disease or same-channel distractor; hard keeps every distractor inside the same disease and the same channels. The tier follows the calendar, three days per cycle, and a row of chips locks one tier by hand. A formula that cannot supply three distractors at its tier steps down one and says so in the question, so a tier never produces a short or empty question.
- **"Learned" now means two right answers in a row.** Each card carries a `streak` next to its box; `weakIds` keeps a card in the not-yet-learned list until the streak reaches two, and the card still returns on its box schedule afterwards — it is marked, not retired. Old saved statistics (no `streak`) are read back from the box number, so an existing list does not suddenly flood.
- **Extra-point indication options are clipped shorter.** A full indication ran past 24 characters in every option; the option now takes the first clause (before 「；」) and clips at 12, keeping one question readable. 分天 still applies: the daily ten only ever draws what is due, so a group's indications are not all asked on one day.
- Tests: `test_extra_loc.ts` (new) checks 41 entries, every one with a sentence ending in 。, no duplicates, a part label, 印堂 as EX-HN3 midline with the eyebrow-midpoint wording, and the note/source boundaries; `test_review.ts` moves the not-yet-learned assertions to the two-in-a-row rule, adds the eighth kind to the order/rate checks, and pins the three-day tier rotation. Positions are not fine-tuned by decision ("close enough, just no gross error"), so the guard is by part instead: each part's box is taken from where the 361 points actually sit and cut into a 3×3 grid, and a landing point must fall inside its declared part's grid (one ring of slack, about 0.6 of a box, absorbs genuinely border points such as 鶴頂 just above the kneecap, 頸百勞 in the neck, 腰奇 at the sacrum) plus stay within 120 mm of a 361 point. On top of that, `data/extra-points-refs.v1.json` records each extra point's named reference — a reference point (四神聰→百會, 太陽→瞳子髎/絲竹空, 印堂→攢竹, 膽囊→陽陵泉, 闌尾→足三里, 35 entries) or a reference channel (夾脊→督脈, half a cun beside the midline) — with the measured distance and a cap about 30% above it, so a point can never drift away from the landmark it is defined by. A head point that lands on the foot fails; a reference point 3 cm off fails; a point a few millimetres off does not. 24 test files, all green.

## 1.21.0 (2026-12-30)

- **Tung's extra points get a real home, as a 2D atlas rather than another layer on the body.** The owner's packaged atlas (94 photographed charts, 57 supplementary single-point views, 17 views, 9 working regions) is served as a self-contained page at `/dongshi/` and linked from the header and from a short section on the About page. Search by point name, group or region, switch between the original chart and the single-point supplement, and every card keeps its own deep link.
- **It stays out of the 3D layer and out of `data/`.** The 361 WHO codes and their consensus coordinates are one system; a lineage's extra points are another. Putting the atlas beside the body instead of on it keeps the coordinate table clean and lets the charts be photographs and hand annotations, which a millimetre point cannot carry.
- **A single self-contained file, so it works offline and can be moved whole.** Images are embedded in the page, nothing is fetched at runtime, `noindex,nofollow` is in the page itself, and `docs/dongshi-2d.md` records the SHA-256 the packaged lookup tool validates — replacing the file without updating that hash is the one way to make the search results lie.
- The page carries the owner's own line that these are teaching photographs for reading and revision, not a needling guide; the About section repeats it next to the link.
- Tests unchanged (23 files green); the atlas is a static page, so `check_docs.py` and the build are the only gates it passes through.

## 1.20.0 (2026-12-30)

- **The seventh review kind ships: point → location sentence.** The owner's own sorting sheet 《傳統經穴與定位》 (361 entries, one sentence per point) is now the single source, so 「足三里 — 定位是」 asks the textbook's sentence and is answered by choosing it out of four. Distractors are the same channel's neighbours first (足三里 → 犢鼻、解溪、上巨虛), which is the harder and more useful contrast; a channel with fewer than three neighbours borrows the nearest ones from elsewhere. 361 sentences match the 361 codes in `data/points.json` exactly — no missing point, no extra one.
- **Data and display are kept apart, as elsewhere in the project.** `data/point-locations.v1.json` holds 361 `{code, name, mer, loc}` items with the source and the GB/T 12346—2021 wording recorded; `scripts/build_loc_static.py` turns it into `site/src/ui/point-loc.ts`, which is what the question branch reads. Names follow the site's own 361 list (the sheet writes 譩𫍻 for 譩譆, and the site's spelling wins, with the sheet's form kept in `name_docx`). Everything is stored simplified and converted only at display time, so the 繁中 UI needed no second copy.
- **Pool: 361 + 361 + 41 + 41 + 195 + 157 + 22 = 1178 cards, seven kinds.** The daily ten still mixes by kind and still spreads 1/3/5/7/14/28; the kind chips gain a seventh entry 「穴 → 定位」 after 「穴 → 經脈」, and a weak row drills on its own.
- **The example page is regenerated from the shipped data**, so its three cards (足三里, 合谷, 風池) now read the same sentences the site will ask; 風池 in particular moves to the sheet's 頸後區 wording instead of the older 與風府相平 formulation.
- 印堂 stays out of the 361 (WHO counts it under the extra points, where the site already has it) and 阿是穴 never enters: neither has a fixed located position to ask about.
- With seven chips the kind row no longer fits one line, so it wraps instead of running past the panel edge.
- Tests: `test_point_loc.ts` (new) checks the count, the code-by-code match against `data/points.json`, the channel split 11/20/45/21/9/19/67/27/9/23/44/14/24/28, the sentence shape (starts with 在, ends with 。, no needling depth or indications), that no two points share a sentence, and the 繁中 residue; `test_review.ts` gains the kind in the order and rate checks. 23 test files, all green.

## 1.19.0 (2026-12-30)

- **The review pool gains a sixth kind: formula → adjuncts.** One card per distinct group of 辨證配穴, asked as 「某病 · 某證型 — 配穴是」 and answered with point names, not codes. Groups that repeat across formulas (肝俞＋腎俞 shows up on six) are stored once, so 185 formula cards give 157 questions instead of the same question six times. The kind table, the chips and the round mixer all know about the new kind, so a weak 「方 → 配穴」 row can be drilled alone like any other.
- **Modification cards now cover 「配」 as well as 「加」.** The earlier batches write 「咽痛加少商」; 第七章 writes 「頭暈頭重配太陽、頭維」. Both are real modification rules, so both make cards — and a sentence that several formulas share (面癱's three patterns, 項痹's three, 落枕's two) is asked once, not three or four times. 11 → 22 modification cards.
- **Pool: 361 + 41 + 41 + 195 + 157 + 22 = 817 cards.** Nothing about the daily ten changed: still ten, still mixed by kind, still spaced 1/3/5/7/14/28.
- **Scope written down instead of implied.** The remaining four 科 (婦兒科 from 244, 皮外傷科 from 260, 五官科 from 281, 急症 from 290, 其他 from 295) are not being imported: the site stays on the diseases and formulas the acupuncture chapters actually treat. Their rows stay at section-page level in the contents. The disease-summary layer that was sketched for this release is dropped for the same reason — a one-line 病機 written by us is editorial content, not the textbook's.
- The 定位句 (name → location sentence) question type is specified but not shipped: the four-option shape and the same-channel distractor rule are settled, and a one-page example with copy buttons was handed over; it waits on the textbook's 各論 location sentences rather than on invented ones.
- Tests: `test_review.ts` gains the adjunct kind in the order and rate checks. 22 test files, all green.

## 1.18.0 (2026-12-29)

- **The rest of 第七章 內科 is in: 122 formulas from print 208–244, transcribed page by page.** 眩暈 (with 附高血壓), 頭痛 (with 附偏頭痛), 痿證 (with 附小兒麻痺後遺症, 重症肌無力, 脊髓空洞症), 癲狂, 癇病, 癡呆, 顫證, 消渴, 脅痛, 胃痛, 腹痛, 嘔吐, 呃逆, 痢疾, 便秘, 癃閉 (with 附慢性前列腺炎, 良性前列腺增生), 陽痿 (with 附性功能障礙), 遺精 and 瘧疾. The pool goes 73 → 195 formulas and 19 → 38 diseases, and all 30 內科 diseases in the contents list now open their group instead of showing a bare page number.
- **The chapter's own logic is kept rather than flattened.** 頭痛 splits its main points by channel (陽明／少陽／太陽／厥陰／全頭痛) and its adjuncts by 外感／內傷, so the five cards each hold the branch the book gives; the 辨證配穴 block hangs on 全頭痛 only, because the other four cards refer to it. 癲狂 keeps 癲證 and 狂證 on separate bases. 癇病 splits 發作期 (one card, with 大發作／小發作 as modifications) from 間歇期 (five pattern cards). 痿證 stores the upper- and lower-limb bases together and notes that 頸夾脊 and 腰夾脊 are both carried by the model's 夾脊 group; 重症肌無力 and 脊髓空洞症 are split by symptom, as the book splits its adjunct lists.
- **Two gaps in the earlier batches close.** 感冒 gains 體虛感冒 (足三里、關元) and 鬱證 gains the four patterns it was missing — 氣鬱化火, 痰氣鬱結, 心神失養, 肝腎虧虛 — so the chapter's six patterns are all there.
- **阿是穴 stays out, including in the headings.** The five 頭痛 cards and 附偏頭痛 hold the 阿是穴 the book lists in their main points as a flag and show the located points only; 脅痛 keeps 「脅間神經痛配相應夾脊穴、阿是穴」 in its modification text with the locationless point marked. 22 cards in total now carry the removed-阿是 flag.
- **The contents list gets the chapter's pages right.** 疝疾 was a misreading of the page — print 243 is 瘧疾, and it is now spelled that way in both the contents and the data; the 附節 of 痿證, 癃閉 and 陽痿 are listed on their rows the way 中風's already were.
- **The 37 scanned pages (print 208–244) are checked in** under `docs/textbook/scans/` by print page, and the directory README now states the full chapter range and what is still missing (婦兒科 from 244, 皮外傷科 from 260, 五官科 from 281, 急症 from 290, 其他病證 from 295).
- Tests: `test_rx_textbook.ts` moves to 195 / 38 / 22 / 6 and to the widened extra-point set (四神聰、胃脘下俞、腰奇、十宣 join); `test_rx_toc.ts` now expects all 30 內科 diseases to be openable and 瘧疾 rather than 疝疾. 22 test files, all green.

## 1.17.0 (2026-12-28)

- **中風 gets its adjunct layer.** The chapter's eight symptom rows — 口角歪斜, 上肢不遂, 下肢不遂, 頭暈, 足內翻, 便秘, 復視, 尿失禁或尿瀦留 — sit as one more row at the end of the 中風 group, each row carrying the textbook's points. They resolve to codes and click through to the model like any formula, so 復視's 球後 lands on the extra-point layer. 足內翻 keeps the textbook's 丘墟透照海 wording in a note while showing the two points separately.
- **Other methods and the safety line travel with them.** 頭針法（頂顳前斜線、頂旁1線、頂旁2線）, 穴位注射 and 電針, plus the text's rehab and prevention lines, are listed under the same row; so is a plain sentence that this is revision material, not first-aid guidance, and that sudden facial droop or one-sided weakness means hospital first.
- **A contents section, so a page number can be looked up without the book.** Chapters 1–11 with print pages, then quick reference groups for 經絡腧穴各論 (the twelve channels open that meridian on the model), 刺灸法各論 and 針灸治療總論, and the 第七章 disease list of 30 內科 conditions with print pages. A disease that already has formulas opens that group; 痿證 and the rest stay as page numbers until their chapter is excerpted. The five other 科 show their section page only.
- **Data files:** `rx-notes.v1.json` (8 adjunct rows) and `textbook-toc.v1.json` (12 chapters, 3 groups, 30 diseases), each with its own generator (`build_rx_static.py` extends, `build_toc_static.py` is new) and test.
- **The 14 scanned pages now live in `docs/textbook/scans/`** by print page, with a short README stating what they are for (checking the transcription) and what they are not (needling instructions). Index stays noindex.
- Two 繁中 用字 fixes on the way: 便秘 stays 秘 (OpenCC maps it to 祕), and 吞咽 is written 吞嚥 in the rehab line.

## 1.16.0 (2026-12-28)

- **Thirty-one more textbook formulas, from two sources the owner supplied.** The 中風 chapter (print 206–208) contributes eight: the five 中經絡 patterns on one shared six-point base, 中臟腑 閉證 and 脫證 on the three-point base, and the 附節 假性延髓麻痺. The 常見針方 v2 sheet contributes twenty-three from seven diseases — 面癱 3, 痹證 4, 頸椎病（項痹）3, 落枕 2, 月經不調 6, 耳鳴耳聾 3, 鬱證 2 — split by pattern exactly as the textbook splits them, so the pool goes 42 → 73 formulas, 11 → 19 diseases, 4 → 6 sections (婦兒科 and 五官科 are new).
- **Shared bases are stored once, not repeated per row.** 中風's five 中經絡 cards all point at the same 水溝、內關、三陰交、極泉、尺澤、委中; only the 辨證配穴 differ. 月經不調 keeps the textbook's 後期／先期／先後無定期 bases and splits the 實寒／虛寒 and 實熱／虛熱 branches into their own cards, as the sheet does.
- **Where the textbook has no fixed location, the card says so instead of inventing one.** 痹證's base is 阿是穴 plus 局部經穴: both are locationless, so the four 痹證 cards carry no main points, list only the pattern's adjunct points, and show 「主穴原為阿是穴（無固定位置），已剔除。」 — the same treatment the two ankle-sprain cards already had. 項痹 and 落枕 lose their 阿是穴 the same way and keep 夾脊、天柱、後溪、申脈、外勞宮. 中風's 附節 lists 咽後壁 in its flags only, since the model has no such point.
- 十二井穴 for 閉證 is spelled out as its twelve points rather than left as a group name, so each one can be clicked. 神闕 in 月經不調 carries a flag that the textbook uses it as a moxa point.
- Review pool follows the data: 361 + 41 + 41 + 73 formulas + 11 modification cards = 527 cards; the formula cards read 73 and the 加減 cards 11 (項痹's 辨經加穴 adds three).
- Tests updated to the new counts (73 / 19 / 6; 17 cards with 阿是穴 removed, 6 with no main points), plus the reverse index now picks an unused point dynamically instead of hard-coding one. `check_data.py` passes with all 73 formulas' point names resolving.

## 1.15.1 (2026-12-28)

- **The site now asks search engines to stay away.** `index.html` carries `<meta name="robots" content="noindex, nofollow">` and `public/robots.txt` disallows every crawler, so the deployed site and a local build behave the same way: readable by whoever has the address, not listed anywhere. The content is a textbook revision index plus the machinery for private formulas, which is not something to surface in search results.
- The Traditional Chinese README no longer lists the Hugging Face dataset mirror; the DOI line stays as the canonical dataset reference.
- No functional change to the app; pool, review and private-formula behaviour are untouched.

## 1.15.0 (2026-12-28)

- **Review shows today, and by type.** A line under the buttons reads how many cards were answered today and how many were right (a small daily counter, reset at local midnight), and a five-row table gives right/wrong over the pool for each kind of card. The row is `answered/pool` with the rate beside it, so a weak kind is visible instead of guessed at. Unanswered kinds show 「—」 rather than 0%, which would read as "always wrong".
- **One kind can be drilled alone.** Six chips above the review — all types plus the five kinds, each with its due count — filter the pool: pick 「奇穴 → 主治」 and the whole round is that kind. Picking it again returns to the mixed deck. The same filter applies to 「練這些」, so a weak list can be practised one kind at a time.
- **A round now ends with its own score.** The end screen reports how many of the round were right and lists the cards missed in that round as chips that jump straight to the card. A 「start review」 button on the same screen begins the next round without going back.
- Corrected in the 1.14.0 notes: the pool is 493 cards (361 + 41×2 + 42 + 8), not 497; the eight modification cards are the ones containing 加.
- Tests: `tests/test_review.ts` at 50 assertions, adding the daily counter (same-day accumulation, midnight reset, corrupt and stale records) and per-kind accuracy (order, unanswered null, rate from right/wrong, empty pool). 21 test files, all green.

## 1.14.0 (2026-12-27)

- **The daily ten questions now cover five kinds of card, not two.** A point can be asked two ways (which channel, which region for an extra point), an extra point can be asked by what it treats, and a textbook formula can be asked by the points it uses or by its modifications. 361 points + 41 extra points × 2 + 42 formulas + 8 modification cards = 493 cards.
- **A round of ten mixes the kinds.** Before, the ten came off the due queue in order, so a streak of due points filled an entire round and a formula card never appeared. `mixDeck` now deals round-robin by kind while keeping the order *inside* each kind, so a missed card still comes first and a whole round is never one kind: a 30-question check came out 6 + 6 + 6 + 6 + 6.
- **Formula answers read as point names, not codes.** The 取穴 answer used to come out as 「CV8、ST25、BL25…」; it now reads 「神闕、天樞、大腸俞…」. Codes were the one thing that had to be looked up elsewhere to make sense of.
- **The modifications card only asks real modifications.** Twelve of the 42 formulas fill the `modify` field at all, and eight of those are a real 「某症加某穴」 rule; the other four hold editorial notes about the textbook's own branches (「教材此处以…」), which are not questions. Only the sentences containing 加 become cards, and the answer text is converted to the display language before it is clipped.
- Fixed: the custom-formula dropdown and the point datalist kept the language they were built in, so switching to 繁中 left 「补肾三针（经穴版）」 simplified in the panel. Option text is now refilled on every language switch.
- Traditional self-check: whole page in 繁中, 0 simplified leftovers, including the two option lists above.
- Tests: `tests/test_review.ts` grew to 37 assertions (mixDeck: length, kind coverage, no duplicates, first-kind order, short pools, empty pool). 21 test files, all green.

## 1.13.2 (2026-12-26)

- A private formula can now mark a point's second name: a point the owner calls by another name in his own notes shows that name on its chip (「水道 又名強腎」), while the chip still jumps to the same 361 point. The alias lives in the formula data (`alias`), not in the point data — a private name never leaks into the public acupoint records.
- Tests: `tests/test_tcm_rx.ts` now 17 assertions, including that a present private file declares its aliases. 21 test files.

## 1.13.1 (2026-12-26)

- Private formulas now cope with the ordinary kind of formula: several points, some of them bilateral, no through-needle at all. A formula lists its side-rule once (`bilateral`, or the male-left/female-right rule) and names which of its points are taken on both sides; the rest fall on the midline (the 任脈 points do).
- The 3D overlay marks every point of the formula — 10 rings for a seven-point formula with three bilateral pairs, 14 for a nine-point one with five — instead of only the first point. The through-needle and the entry patch are drawn **only** when the formula actually has them, so a plain multi-point formula no longer shows a stray needle.
- The card lists all points as chips (Chinese point names only, no codes), tags the bilateral ones with 「雙」, drops the through-needle and entry-area rows when the formula has none, and shows 「雙側」 instead of the male/female switch for a bilateral formula.
- Framing follows the formula: a through-needle formula still frames the foot closely enough to read the needle; a multi-point formula frames all its points (one-sided for bilateral ones, so the camera does not sit at an angle).
- Tests: `tests/test_tcm_rx.ts` grew to 15 assertions, including that the private file (when present) declares the bilateral points and the side rule, and that the suite still asserts the public build carries no formula at all. 21 test files.

## 1.13.0 (2026-12-25)

- A **private formula section** for formulas the user dictates himself, kept off the public site by construction rather than by discipline. The data lives in `site/private/tcm-rx.local.ts`, a directory excluded from version control; the app reaches it only through the `virtual:private-rx` module that `site/vite.config.ts` fills in when that file exists. A public build — CI, GitHub Pages, any fresh clone — resolves the module to an empty list, and the whole section is not generated: no empty section, no dead row, no name in the HTML.
- So the site ships the *mechanism* and none of the *content*. A local build (`npm run build` on a machine that has the private file) has the section; the deployed site never does. Deleting the file is the off switch, and it needs no code change.
- The section opens with a row per formula; tapping one isolates the point, draws a through-needle and an entry-region patch on the model, and shows a formula card: main point, needle direction, entry region, side rule, a note, and the source line.
- The card states only what was dictated — where to enter, which way to push, which side. It says in as many words that depth, retention time and outcome were **not** recorded, so nothing is filled in on the user's behalf.
- The side rule is a switch, not a sentence: two buttons rebuild the overlay on the other foot, with one side as the default.
- The entry region is a twelve-sided patch 22 mm across, lifted 2.5 mm above the skin at the point — a region, not a new point, so no code is invented for it. The needle is a two-segment line lifted clear of the concave border of the foot (a straight line would have run under the skin and been invisible), tapering to an arrowhead at the far end. `anno-links` learned `via` (polyline via-points) and a per-link radius for this.
- Leaving is symmetrical: picking any of the 361 points, another formula or 「顯示全部」 clears the overlay and restores the 153 extra-point markers.
- Tests: new `tests/test_tcm_rx.ts` — the test build uses a stub for the virtual module, so the suite asserts the public list is **empty** (a private formula leaking into a public build fails CI), that an unknown id resolves to nothing, and, when a private file is present on the machine, that its fields are complete and declare depth/outcome unrecorded. 21 test files.
- Traditional self-check: 629 nodes whole page with the private build, 0 simplified leftovers; the public build has no section to check.

## 1.12.0 (2026-12-24)

- The annotation panel now opens the extra points by region, in the textbook's own five blocks: 頭頸 27 points, 胸腹 4, 背 56, 上肢 46, 下肢 20 — 153 in all, counted next to each button. One tap keeps only that region on the model *and* in the single-point list, and frames it; the view swings to the back for 背 and stays put when you return to 全部. Tapping the active region again clears it, as does 「顯示全部」.
- The mapping lives in `site/src/ui/extra-blocks.ts` (細部位 → 五區), shared by the panel, the 3D visibility filter and the tests, so a new part in the data file can never silently land in the wrong block: an unknown part maps to null and the point simply stays out of every region.
- Region and lineage filters stack: pick 奇穴 then 下肢 and you get the 20 lower-limb points; the group isolation from 1.11.0 (八邪's eight points) still works inside a region.
- Tests: new `tests/test_extra_blocks.ts`, 26 assertions — block order, every part mapped, no part mapping outside the five blocks, all 41 items assigned, per-block counts 14/2/7/11/7 by entry (27/4/56/46/20 by point), and the awkward entries (夾承漿, 三角灸, 肩前, 印堂) landing where the textbook puts them. 20 test files.
- Traditional self-check: 609 nodes whole page, 237 nodes in the panel, 0 simplified leftovers — the region buttons, the counts and the 奇穴分區 label all render in Traditional Chinese.

## 1.11.0 (2026-12-24)

- Multi-point extra points are now one search result instead of a scatter of single points. Typing 八邪 lists a single row — **8 點 八邪 EX-UE9** — above the per-point detail; the same holds for 十宣 (10), 四縫 (8), 八風 (8), 二白 (2), 腰痛點 (2), 太陽 and every other paired or grouped point. Clicking that row shows the whole group at once: every member stays lit while the camera frames it, and points sitting on the back (夾脊, 腰眼, 痞根) swing the view around to the back instead of staring at the chest.
- Framing is taken from one side only for bilateral groups, so 夾脊 shows its 17 pairs along the spine and 八邪 shows the four web points of one hand at close range; the count in the row and in the panel message ("八邪（8）") still reports the full set.
- Per-point detail is capped at twelve rows once a group row exists, so 夾脊's 46 points no longer push everything else out of the list. 「顯示全部」, picking any of the 361 points, or starting a new search clears the group isolation.
- The 《針灸學》 extra-point worksheet (39 entries, 40 rows with 金津／玉液 split, five regions, pages 114–122) was checked against the live data: all 40 rows present, 主治 and page identical, 41 groups / 153 points on the site (the extra one is 印堂, kept as its own entry by request). No data change was needed — this version only changes how the groups are reached.
- Traditional self-check: 597 nodes, 0 simplified leftovers; the new 「N 點」 badge renders 點 in Traditional Chinese.

## 1.10.0 (2026-12-24)

- Wrong answers now leave a trail. The panel keeps two lists beside the review section: **未掌握** — cards that have been missed and are still sitting in the first box — and **上次答錯** — cards whose most recent answer was wrong, even if the card has since climbed back up. A card appears in both until it is answered right once, then leaves both.
- Each list is a row of clickable chips with a count and a 「練這些」 button. A chip jumps to the card: a point flies to the 3D model and opens its card, a formula isolates its points and opens its group. 「練這些」 starts a round from that list alone. Lists longer than twelve chips show the first twelve and a 「還有 N 張」 tail.
- A round is now ordered rather than merely shuffled: cards missed last time come first, then never-mastered cards, then the rest of what is due; order inside each group is seeded by card id, so reopening the same day gives the same sequence.
- State gained a `lastOk` flag written on every answer. Records saved before this version have no flag and are migrated as "not wrong last time", so an upgrade does not flood both lists; a card with no record at all appears in neither.
- Review logic tests grew from 28 to 37 assertions: wrong answer marks last-miss, right answer clears it, legacy records migrate quietly, both lists track a card through wrong → right → wrong, and unrecorded cards stay out of both.
- Traditional self-check: 682 nodes and 25 nodes inside the review section, 0 simplified leftovers. Lists, buttons and the 「·」 separator in formula labels all render in Traditional Chinese.

## 1.9.0 (2026-12-24)

- Daily review. A new panel section offers ten questions a day, drawn from the 403 cards the site can already support: each of the 361 acupoints asks which channel it belongs to, and each textbook formula that has main points asks which points it uses. Answers are four choices, one right, three drawn from the same pool (other channels, other formulas), shuffled by a seed derived from the card id so the same card always presents the same way.
- Scheduling is boxed spaced repetition: a right answer moves the card up a box, a wrong one drops it back to the first, and boxes sit at 1, 3, 5, 7, 14 and 28 days. State lives in `localStorage` under `acu-nexus.review.v1`, one record per card, and a corrupted record is dropped on its own rather than blanking the panel. The logic is pure and tested (28 assertions in `tests/test_review.ts`): due calculation, box promotion and demotion, clamping at the last box, tolerating malformed storage, deterministic option building.
- Answered questions mark the choice red or green in place, name the right answer, and offer the next card; ending a round leaves the due count updated. Switching language mid-round redraws the same question rather than dropping it.
- Export writes every card as tab-separated `front / back / tags` (one tag per kind: point or formula), which Anki imports directly. 401 rows today: the two formulas whose main points were all 阿是穴 are skipped rather than exported empty.
- Traditional Chinese: `复习` now maps to `複習`, not `復習` (the general `复 → 復` rule was right for 恢复 but wrong here); tests cover both. Panel-level and section-level self-checks: 604 nodes and 13 nodes respectively, 0 simplified leftovers.

## 1.8.0 (2026-12-23)

- Alternate points in the Ni panel are now clickable. Several class notes name points that are *not* part of the formula ("頰車、下關是另提的局部選項", "脊旁例另提合陽"). Those names now render as dashed chips inside the note: clicking one jumps to the point and opens its card, but leaves the formula's own isolation and highlight untouched. Names that already belong to the formula stay plain text, so the note does not repeat what the branch list above it already shows.
- Both formula panels got a filter box. Typing narrows the list to formulas whose name, points or note contain the text; a group whose name matches opens with all its formulas, the rest collapse. Clearing the box restores the full list with every group closed.
- The three action buttons in a Ni formula (copy text, copy link, save) no longer wrap onto two rows in the narrow panel; they share one row at equal width.
- Traditional self-check fix: `床` is not a simplified character. The OpenCC table maps it to the old form `牀`, which made "臨床篇" report as a leftover on every audit. Conversion and the audit now share one keep-as-is list, so the text stays 臨床 and the check stops flagging it. Tests cover both directions.
- Verification: deep link `#rx=RX-NH-006` isolates 4 points, clicking 頰車 keeps `groupSel` on the formula (5 points visible), the filter hides the second group on 「腰」 and restores 11 formulas when cleared, the three buttons measure the same top and width, traditional self-check 856 nodes / 0 leftovers, 18/18 test files.

## 1.7.0 (2026-12-22)

- Ni Haixia formulas (V5) are in: 11 class examples condensed from the public 《人紀·針灸》 lecture notes, kept as their own panel below the textbook formulas. Each entry carries the condition as it was raised in class, the points that were named (kept as branches — 新痛 / 久痛, 正中 / 脊旁, 上牙 / 下牙 — instead of being flattened into one prescription), the class note, and the section/page of the compiled transcript. Data lives in `data/ni-formulas.v1.json`, generated into the site by `scripts/build_ni_static.py`.
- Same affordances as the textbook formulas: click a name to jump to the 3D point, click the row to isolate the set, copy the formula as text, copy its deep link (`#rx=RX-NH-001`), star it into the saved list. Isolating a formula also hides the annotation layer.
- What is deliberately not here: needling angle/depth/sequence, any efficacy claim, and any transcription of the lecture itself. Points the model has no surface position for (安眠, as named in class) are listed by name only and cannot be clicked.
- `scripts/check_data.py` now also checks the new file: id format, page format, every branch code present in the 361-acupoint table, extra points resolvable.
- Label and text no longer run together in the Ni panel: 課堂說明 / Class note now carries its colon in the label itself (and the copied text no longer doubles it).
- Traditional-Chinese self-check on the new panel: 1745 nodes, 0 simplified leftovers.

## 1.6.0 (2026-12-22)

- Formula deep links: a formula now has an address — `#rx=RX-TB-018` opens the site with that formula already selected and its points isolated, and `#rx=RX-TB-018,mod` does the same with the modification points lit. Point links (`#LU5_L`) still behave as before; the two forms do not collide. Logic lives in `site/src/ui/rx-hash.ts` (pure, 20 assertions in `tests/test_rx_hash.ts`).
- "Copy link" button in a formula card: puts the deep link on the clipboard, keeping the modification-light state if it is on. "Copy formula" now ends with that link instead of the bare site URL, so a pasted formula points at itself.
- "Pick a formula" button in the panel header: draws a random formula that has points (never the one currently open), so revision does not start from scrolling the list.
- CI now gates publishing: `scripts/check_data.py`, `scripts/check_docs.py` and `node tests/run.mjs` run before `npm run build`, so a broken dataset or a stale version string fails the Pages deploy instead of shipping.
- Traditional-Chinese self-check on the two new controls: 737 nodes, 0 simplified leftovers.

## 1.5.0 (2026-12-20)

- Saved formulas: the star button in a formula card adds it to a "saved" group pinned at the top of the textbook-formula panel (kept in `localStorage`, ids only, so a rename in the dataset does not corrupt the list). Clicking an entry opens that formula and isolates its points on the body.
- "Light up with modification points" on a formula that has modification notes: one click brightens main + adjunct + the points named in the notes (only those with a real surface position), so you can see the whole needle set for the case instead of the baseline formula alone. Clicking again returns to main + adjunct.
- While a formula (or a custom combination) is isolated, the annotation layer — 153 extra-point markers, user points and area fills — is hidden, so the purple rings no longer bury the few points you are looking at. Deselecting restores it.
- New `scripts/check_data.py`: structural check across `points.json`, `extra-points.json` and `rx-textbook.v1.json` — duplicate codes, out-of-range coordinates, malformed extra-point codes, formula point names that no longer resolve, page numbers. Exits 1 on problems; run it together with the other checks.
- Traditional-Chinese self-check on the three new controls: 634 nodes, 0 simplified leftovers.

## 1.4.0 (2026-12-20)

- Acupoint names inside the textbook modification notes are now clickable. The note is a sentence ("sore throat, add 少商"), so the splitter in `site/src/ui/rx-modify.ts` matches the dictionary of 361 codes plus the extra-point layer, prefers the longest name, and skips meridian names (手太陽 / 太陽經 stay text). Channel points jump like any other chip; extra points (太陽、印堂、四神聰) reuse the extra-point jump and are greyed out when the model has no position. 12 formulas carry notes, cutting 48 acupoint labels.
- Formula-level copy: each formula has a "copy this formula" button that puts disease · pattern, main points, adjunct points, the modification text and the page number on the clipboard as plain text, ready to paste to a classmate. Button flips to "copied" for 1.4 s; falls back to `execCommand` when the clipboard API is unavailable.
- New `docs/DATASET.md`: what each file in `data/` contains, where it came from, the coordinate frame, what is deliberately left out (Ashi, Tung, Ni Haixia formulas), and how to rebuild/verify.
- Traditional-Chinese self-check re-run on the new button and the 48 new labels: 0 simplified leftovers.

## 1.3.0 (2026-12-19)

- Annotation focus adapts to the body part: jumping to a single annotation used to fly to a fixed 420 mm, which put you nose-to-skin on the back. The distance is now derived from the bounding box of the smallest body part that contains the point (hand ≈ 750 mm, back ≈ 1150 mm), so the surrounding bony landmarks stay in frame. Pure function `annoFocusDistance()` in `site/src/ui/focus.ts`, covered by `tests/test_focus_distance.ts`.
- Area annotations are now clickable: hovering a band or polygon highlights it (cursor becomes a magnifier), clicking frames the whole area and names it in the annotation panel. Small areas such as 三角灸 are padded to a minimum 200 mm span so they do not fill the screen.
- Area fills are more legible: polygons 0.38 and bands 0.28 opacity (was a flat 0.22), outlines at 0.95.

## 1.2.1 (2026-12-17)

- Traditional-Chinese fix: the acupoint card's "nearest bone" line still printed the simplified form (`脛骨` was shown as `胫骨`). It now goes through the same conversion as every other Chinese string on the page.
- New check `scripts/verify-hant.mjs`: loads the site in `?lang=zh-Hant`, expands all textbook-formula groups and a point card, then runs the in-page `auditHant()` over the whole visible page and exits non-zero on any simplified leftover. Run it after shipping any new button or panel: `node scripts/verify-hant.mjs [base-url]`. Current result: 1502 text nodes checked, 0 leaks.

## 1.2.0 (2026-12-16)

- V3 extra points: all 40 entries of the textbook's extra-point section are built in — 153 points, read-only, in their own lineage (`奇穴`, violet hollow rings). Head and neck 27, chest and abdomen 4, back 57 (including 46 Jiaji points, C2–L5), upper limb 46, lower limb 20.
- Point groups: members are named after the group (`八邪·第1蹼`, `夾脊·T5左`), so searching a group name lists every member — the same rule used for the Tung lineage's 腕順一/二/三.
- Area annotations: a new annotation type with two shapes — `polygon` (三角灸's triangle) and `band` (a 24 mm strip beside the spine for 夾脊). Areas are lifted 2.5 mm along the surface normal so they sit on the skin.
- A 13th division (膝) for points on the knee, so imported points no longer have to be filed under thigh or calf.
- Positioning statement: extra points are approximate reading and region-navigation aids, not clinical needling locations.
- V4 textbook prescriptions: a "Textbook prescriptions" panel with all 42 formulas from the textbook (11 diseases), grouped by disease; each formula lists main points, adjunct points and the modification notes, points jump to the 3D body, and points outside the 361 codes (Taiyang, Dingchuan, Anmian) jump to their built-in extra points; any that has no position in the model stays a plain label. Generated from `data/rx-textbook.v1.json` by `scripts/build_rx_static.py`.
- Point-to-formula index: every acupoint card now lists the textbook formulas that use it — three at a time, expandable — and clicking one opens that formula in the panel and focuses its points on the body.
- Search now reaches the 42 textbook formulas by disease, pattern, section, page or point code; typing a point name also lists the formulas that use it, with the point itself still first.
- Export now leaves the built-in layer out by default, so re-importing a personal file cannot duplicate built-in points; references to built-in points are kept, since those points are rebuilt on load.

## 1.1.0 (2026-12-16)

- V2 lineage layer: personal points can carry one or more lineages; the 3D view draws a segmented hollow ring per lineage and the panel filters by lineage.
- Table-based batch import: paste a table (tab, CSV or Markdown pipe) to create a lineage, point groups, points, codes and indications in one go; points are placed on the body by division and spread out automatically.
- One side first: build the left points, correct them, then mirror a single point or fill every opposite side; points can be repositioned by clicking another place on the surface.
- Storage schema v3 (`acu-nexus.annotations.v3`); v2 and v1 keys stay readable and are kept, nothing is deleted on upgrade.
- Repeatable tests: `node tests/run.mjs` runs the unit suites in the repository, `node tests/e2e/v2-lineage.mjs` runs the headless import → mirror → export → overwrite → restore flow.

## 1.0.1 (2026-11-24)

- Documentation: states how the points were located (point-by-point consensus of a panel of seven acupuncturists) and retitles the dataset accordingly.
- No coordinate changed. The version fields and the annotation note in the data files were updated.

## 1.0.0 (2026-11-22)

First public release.

- `data/points.json`, `data/points.csv`: 361 WHO 2008 point codes, 670 points (309 bilateral codes x 2 + 52 midline codes) on the Z-Anatomy male standing body, with the nearest bone and the distance to it.
- `data/meridians.json`: surface lines of the 14 meridians on the skin (66 segments).
- `data/rulers.json`: 27 proportional bone (skeletal) measurements of WHO 2008 with 31 instances on the body and 19 derived landmarks.
- `data/body/*.glb`: seven anatomical layers of the Z-Anatomy body (2,812 objects).
- `data/manifest.json`, `schema/`, `scripts/validate.py`.
