#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""由使用者提供的《常見病針方-第一批.docx》產出資料檔與站內靜態表。

規則（與 build_rx_static.py 同口徑）：
- 穴名繁轉簡後比對 361 穴；查不到的走奇穴表；阿是穴無固定位置，只記文字不入穴碼。
- 出處照抄原文，另拆出「來源類型」：六種來源裡五種是網站科普（醫學教育網四篇、岳陽醫院一篇），
  一種是診療指南。科普方與教材方分屬不同可信層級，資料層就分開，不混在同一份清單。
- 方為來源照錄，不含刺法深度，不作臨床指引。

用法：python3 scripts/build_rx_web.py [docx 路徑]
"""
import json
import re
import sys
import zipfile
from pathlib import Path

import zhconv

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
OUT_JSON = DATA / 'rx-web.v1.json'
OUT_TS = ROOT / 'site' / 'src' / 'ui' / 'rx-web.ts'
DEFAULT_DOCX = Path('/home/user/.doubao/agent_mode/workspace/.sessions/38457890014743298/attachments/常見病針方-第一批.docx')


def fold(s: str) -> str:
    s = re.sub(r'[\s\u3000·・]', '', s.strip())
    s = re.sub(r'穴$', '', s)
    return zhconv.convert(s, 'zh-cn')


def simp(s: str) -> str:
    return zhconv.convert(s.strip(), 'zh-cn')


def rows_of(docx: Path):
    x = zipfile.ZipFile(docx).read('word/document.xml').decode('utf-8')
    out = []
    for r in re.findall(r'<w:tr[ >].*?</w:tr>', x, re.S):
        cells = [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', c))
                 for c in re.findall(r'<w:tc>.*?</w:tc>', r, re.S)]
        out.append([c.strip() for c in cells])
    return out


def split_points(text: str) -> list[str]:
    return [x for x in re.split(r'[、，,]', text or '') if x.strip()]


def source_of(raw: str) -> dict:
    """把出處原文拆成 來源類型／機構／篇名／日期。"""
    raw = raw.strip()
    m = re.match(r'^(.*?)[：:](.*)$', raw)
    head, tail = (m.group(1).strip(), m.group(2).strip()) if m else ('', raw)
    d = re.search(r'[（(](\d{4}-\d{2}-\d{2})[）)]', tail)
    date = d.group(1) if d else ''
    title = re.sub(r'[（(]\d{4}-\d{2}-\d{2}[）)]$', '', tail).strip().strip('《》')
    if '指南' in raw:
        # 指南沒有「網站：篇名」格式，整條即書名；《中醫兒科常見病診療指南·小兒泄瀉》
        kind = 'guideline'
        publisher = simp(raw.strip('《》').split('·')[0])
    elif head:
        kind, publisher = 'web', head
    else:
        kind, publisher = 'web', ''
    return {'type': kind, 'publisher': simp(publisher), 'title': simp(title), 'date': date, 'raw': simp(raw)}


def main(docx: Path) -> int:
    pts = json.loads((DATA / 'points.json').read_text(encoding='utf-8'))['points']
    code_of = {}
    for p in pts:
        code_of.setdefault(fold(p['name_zh']), (p['code'], p['name_zh']))
    extra = json.loads((DATA / 'extra-points.json').read_text(encoding='utf-8'))['items']
    ex_code = {}
    for e in extra:
        ex_code.setdefault(fold(e['name']), (e['code'], e['name']))

    table = rows_of(docx)
    header = table[0]
    assert header[:6] == ['病', '證型', '主穴', '證型配穴', '出處', '備註'], header

    items, sources, missing = [], {}, []
    for row in table[1:]:
        disease, pattern, main_raw, adj_raw, src_raw, note = (row + [''] * 6)[:6]
        src = source_of(src_raw)
        key = (src['type'], src['publisher'], src['title'], src['date'])
        if key not in sources:
            sources[key] = {'id': f'SRC-{len(sources) + 1}', **src}
        sid = sources[key]['id']

        rec = {'id': f'RX-WB-{len(items) + 1:03d}', 'disease': simp(disease), 'pattern': simp(pattern),
               'main': [], 'adjunct': [], 'mainText': simp(main_raw), 'adjunctText': simp(adj_raw),
               'note': simp(note), 'source': sid, 'sourceType': src['type'], 'ashi': False}
        for col, dst in ((main_raw, 'main'), (adj_raw, 'adjunct')):
            for name in split_points(col):
                k = fold(name)
                if k in code_of:
                    code, canon = code_of[k]
                    rec[dst].append({'name': canon, 'code': code, 'kind': 'point'})
                elif k in ex_code:
                    code, canon = ex_code[k]
                    rec[dst].append({'name': canon, 'code': code, 'kind': 'extra'})
                elif '阿是' in name:
                    rec['ashi'] = True
                else:
                    missing.append((rec['id'], dst, name))
        items.append(rec)

    if missing:
        raise SystemExit(f'穴名未命中：{missing}')

    src_list = list(sources.values())
    counts = {
        'items': len(items),
        'diseases': len({i['disease'] for i in items}),
        'sources': len(src_list),
        'web': sum(1 for i in src_list if i['type'] == 'web'),
        'guideline': sum(1 for i in src_list if i['type'] == 'guideline'),
        'ashi': sum(1 for i in items if i['ashi']),
    }
    doc = {
        'dataset': 'rx-web 常見病針方（網站科普層）',
        'version': '1.0',
        'source_document': docx.name,
        'note': ('由使用者提供的《常見病針方-第一批.docx》逐列轉出，文字照錄、未改寫；'
                 '來源類型分兩層：web＝網站科普（醫學教育網四篇、岳陽醫院一篇），guideline＝診療指南。'
                 '科普方不與教材方同層，站內另列一區，不作臨床針刺指引。'),
        'counts': counts,
        'sources': src_list,
        'items': items,
    }
    OUT_JSON.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    # 站內靜態表：只帶顯示需要的欄位，座標與刺法不入
    rows = []
    for it in items:
        rows.append({
            'id': it['id'], 'disease': it['disease'], 'pattern': it['pattern'],
            'main': [{'name': p['name'], 'code': p['code'], 'kind': p['kind']} for p in it['main']],
            'adjunct': [{'name': p['name'], 'code': p['code'], 'kind': p['kind']} for p in it['adjunct']],
            'note': it['note'], 'sourceType': it['sourceType'], 'source': it['source'],
            'ashi': it['ashi'],
        })
    head = ['// 網絡科普方靜態表：由 scripts/build_rx_web.py 自 data/rx-web.v1.json 生成，請勿手改。',
            '// 來源：使用者提供的《常見病針方-第一批.docx》77 方；來源類型 web（網站科普）與 guideline（診療指南）分層。',
            '// 文字照錄來源，不含刺法深度與操作處置，不作臨床針刺指引；阿是穴無固定位置，只記文字。',
            '',
            'export interface WebRxPoint { name: string; code: string; kind: \'point\' | \'extra\' }',
            'export interface WebRxSource { id: string; type: \'web\' | \'guideline\'; publisher: string; title: string; date: string; raw: string }',
            'export interface WebRx { id: string; disease: string; pattern: string; main: WebRxPoint[]; adjunct: WebRxPoint[]; note: string; sourceType: \'web\' | \'guideline\'; source: string; ashi: boolean }',
            '',
            "export const WEB_RX_SOURCES: WebRxSource[] = [",
            ]
    for s in src_list:
        head.append('  ' + json.dumps({k: s[k] for k in ('id', 'type', 'publisher', 'title', 'date', 'raw')},
                                      ensure_ascii=False).replace('"', "'") + ',')
    head += ['];', '', 'export const WEB_RX_DISEASES: string[] = [']
    seen = []
    for it in items:
        if it['disease'] not in seen:
            seen.append(it['disease'])
    head += ['  ' + json.dumps(d, ensure_ascii=False) + ',' for d in seen]
    head += ['];', '', 'export const WEB_RX: WebRx[] = [']
    for r in rows:
        head.append('  ' + json.dumps(r, ensure_ascii=False).replace('"', "'") + ',')
    head += ['];', '']
    OUT_TS.write_text('\n'.join(head), encoding='utf-8')
    print(f'{OUT_JSON.name}: {counts}')
    print(f'{OUT_TS.name}: {len(items)} 方、{len(seen)} 病')
    return 0


if __name__ == '__main__':
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DOCX))
