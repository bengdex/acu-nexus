#!/usr/bin/env python3
"""由 data/textbook-toc.v1.json 產出 site/src/ui/rx-toc.ts（教材目錄）。

- 經名比對 MERIDIANS 的簡體名，命中者給 mer code，面板可一鍵隔離該經。
- 病名比對教材方表；有方的病給 jump=true，面板可直接跳到該病分組。
- 顯示文字一律存簡體，繁中由 toHant 即時轉回。
"""
import json
from pathlib import Path

import zhconv

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site' / 'src' / 'ui' / 'rx-toc.ts'

MER = [
    ('LU', '手太阴肺经'), ('LI', '手阳明大肠经'), ('ST', '足阳明胃经'), ('SP', '足太阴脾经'),
    ('HT', '手少阴心经'), ('SI', '手太阳小肠经'), ('BL', '足太阳膀胱经'), ('KI', '足少阴肾经'),
    ('PC', '手厥阴心包经'), ('TE', '手少阳三焦经'), ('GB', '足少阳胆经'), ('LR', '足厥阴肝经'),
]
MER_CODE = {zhconv.convert(n, 'zh-cn'): c for c, n in MER}


def simp(s: str) -> str:
    return zhconv.convert(s, 'zh-cn')


def jstr(v) -> str:
    return json.dumps(v, ensure_ascii=False)


doc = json.loads((ROOT / 'data' / 'textbook-toc.v1.json').read_text(encoding='utf-8'))
rx = json.loads((ROOT / 'data' / 'rx-textbook.v1.json').read_text(encoding='utf-8'))['items']
has_rx = {simp(it['disease']) for it in rx}

chapters = [{'part': simp(c['part']), 'title': simp(c['title']), 'page': str(c['page'])}
            for c in doc['chapters']]
groups = []
for g in doc['groups']:
    items = []
    for it in g['items']:
        name = simp(it['name'])
        rec = {'name': name, 'page': str(it['page'])}
        if name in MER_CODE:
            rec['mer'] = MER_CODE[name]
        items.append(rec)
    groups.append({'title': simp(g['title']), 'items': items})
sections = []
for s in doc['sections']:
    dis = []
    for d in s.get('diseases') or []:
        name = simp(d['name'])
        dis.append({'name': name, 'page': str(d['page']),
                    'extra': simp(d.get('extra') or ''), 'jump': name in has_rx})
    sections.append({'name': simp(s['name']), 'page': str(s['page']), 'diseases': dis})

lines = [
    '// 教材目錄靜態表：由 scripts/build_toc_static.py 自 data/textbook-toc.v1.json 生成，請勿手改。',
    '// 來源：梁繁榮、王華主編《針灸學》新世紀第五版（中國中醫藥出版社 2021）目錄紙本 13–23 頁。',
    '// 頁碼為紙本頁；正文 PDF 頁碼＝紙本頁碼＋25。本表只作查頁與跳轉索引。',
    '',
    'export interface TocChapter { part: string; title: string; page: string }',
    'export interface TocItem { name: string; page: string; mer?: string }',
    'export interface TocGroup { title: string; items: TocItem[] }',
    'export interface TocDisease { name: string; page: string; extra: string; /** 站內已有教材方，可跳 */ jump: boolean }',
    'export interface TocSection { name: string; page: string; diseases: TocDisease[] }',
    '',
    'export const TOC_CHAPTERS: TocChapter[] = [',
]
for c in chapters:
    lines.append('  { ' + ', '.join(f'{k}: {jstr(c[k])}' for k in ('part', 'title', 'page')) + ' },')
lines += ['];', '', 'export const TOC_GROUPS: TocGroup[] = [']
for g in groups:
    lines.append('  { title: ' + jstr(g['title']) + ', items: [' +
                 ', '.join('{ ' + ', '.join(f'{k}: {jstr(v[k])}' for k in v) + ' }' for v in g['items']) + '] },')
lines += ['];', '', 'export const TOC_SECTIONS: TocSection[] = [']
for s in sections:
    dis = ', '.join('{ ' + ', '.join(f'{k}: {jstr(v[k])}' for k in v) + ' }' for v in s['diseases'])
    lines.append('  { name: ' + jstr(s['name']) + ', page: ' + jstr(s['page']) + ', diseases: [' + dis + '] },')
lines += ['];', '']
OUT.write_text('\n'.join(lines), encoding='utf-8')
print(f'寫入 {OUT.relative_to(ROOT)}：{len(chapters)} 章、{len(groups)} 速查組、'
      f'{len(sections)} 科、{sum(len(s["diseases"]) for s in sections)} 病（有方 {sum(1 for s in sections for d in s["diseases"] if d["jump"])}）')
