#!/usr/bin/env python3
"""由 data/rx-textbook.v1.json 產出站內靜態針方表 site/src/ui/rx-textbook.ts。

規則：
- 穴名轉 361 穴碼（points.json 的 name_zh，繁轉簡後比對）；查不到的走奇穴表（extra-points.json），
  命中者與 361 穴一樣給穴碼，另記在 extra 清單，前端以「模型未收／奇穴」樣式顯示。
- 顯示文字（科別、病名、證型、加減）一律存簡體：繁中模式由 toHant 即時轉回。
- 座標與刺法不入此檔；方為教材照錄，非臨床操作指引。
"""
import json
import re
from pathlib import Path

import zhconv

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site' / 'src' / 'ui' / 'rx-textbook.ts'


def fold(s: str) -> str:
    s = re.sub(r'[\s\u3000·・]', '', s.strip())
    s = re.sub(r'穴$', '', s)
    return zhconv.convert(s, 'zh-cn')


def simp(s: str) -> str:
    return zhconv.convert(s, 'zh-cn')


pts = json.loads((ROOT / 'data' / 'points.json').read_text(encoding='utf-8'))['points']
code_of = {}
for p in pts:
    code_of.setdefault(fold(p['name_zh']), p['code'])

ex = json.loads((ROOT / 'data' / 'extra-points.json').read_text(encoding='utf-8'))['items']
ex_code = {}
for e in ex:
    ex_code.setdefault(fold(e['name']), e['code'])

rx = json.loads((ROOT / 'data' / 'rx-textbook.v1.json').read_text(encoding='utf-8'))['items']

rows = []
missing = []
for it in rx:
    rec = {'id': it['id'], 'section': simp(it['section']), 'disease': simp(it['disease']),
           'pattern': simp(it.get('pattern') or ''), 'main': [], 'adjunct': [],
           'mainExtra': [], 'adjunctExtra': [],
           'modify': simp(it.get('modify_raw') or ''), 'page': str(it.get('page_print') or ''),
           'ashiRemoved': any('阿是' in f for f in (it.get('flags') or []))}
    for grp, dst, xdst in (('main', 'main', 'mainExtra'), ('adjunct', 'adjunct', 'adjunctExtra')):
        for name in it.get(grp) or []:
            key = fold(name)
            if key in code_of:
                rec[dst].append(code_of[key])
            elif key in ex_code:
                rec[xdst].append({'name': simp(name), 'code': ex_code[key]})
            else:
                missing.append((it['id'], grp, name))
    rows.append(rec)

if missing:
    raise SystemExit(f'穴名未命中：{missing}')

# 排序：科別（內科→婦科→皮膚科→外傷與其他，按教材出現序）、病名按出現序、方按原序
sec_order, dis_order = {}, {}
for it in rx:
    sec_order.setdefault(simp(it['section']), len(sec_order))
    dis_order.setdefault(simp(it['disease']), len(dis_order))
rows.sort(key=lambda r: (sec_order[r['section']], dis_order[r['disease']], r['id']))


def jstr(v) -> str:
    return json.dumps(v, ensure_ascii=False)


lines = [
    '// 教材針方靜態表：由 scripts/build_rx_static.py 自 data/rx-textbook.v1.json 生成，請勿手改。',
    '// 來源：梁繁榮、王華主編《針灸學》新世紀第五版（中國中醫藥出版社 2021）下篇針灸治療。',
    '// 穴位一律記 361 穴碼；模型未收者（多為經外奇穴）列於 mainExtra／adjunctExtra，只作文獻對照。',
    '// 方為教材照錄，不含刺法深度與操作處置，不作臨床針刺指引；阿是穴無固定位置已剔除。',
    '',
    'export interface TextbookExtra { name: string; code: string }',
    '',
    'export interface TextbookRx {',
    '  id: string;',
    '  section: string;',
    '  disease: string;',
    '  pattern: string;',
    '  main: string[];',
    '  adjunct: string[];',
    '  mainExtra: TextbookExtra[];',
    '  adjunctExtra: TextbookExtra[];',
    '  modify: string;',
    '  page: string;',
    '  /** 教材原方含阿是穴（無固定位置，已剔除）；8 方有此旗標，其中 2 方主穴因此為空。 */',
    '  ashiRemoved: boolean;',
    '}',
    '',
    'export const TEXTBOOK_RX: TextbookRx[] = [',
]
for r in rows:
    lines.append('  { ' + ', '.join(
        f'{k}: {jstr(r[k])}' for k in ('id', 'section', 'disease', 'pattern', 'main', 'adjunct',
                                        'mainExtra', 'adjunctExtra', 'modify', 'page', 'ashiRemoved')) + ' },')
lines += ['];', '',
          '/** 科別分組（按教材出現序），供面板分節用。 */',
          'export const TEXTBOOK_SECTIONS: string[] = ' + jstr(list(sec_order)) + ';', '',
          '/** 病名分組（按教材出現序）。 */',
          'export const TEXTBOOK_DISEASES: string[] = ' + jstr(list(dis_order)) + ';', '']
OUT.write_text('\n'.join(lines), encoding='utf-8')
print(f'寫入 {OUT.relative_to(ROOT)}：{len(rows)} 方、{len(sec_order)} 科、{len(dis_order)} 病')
