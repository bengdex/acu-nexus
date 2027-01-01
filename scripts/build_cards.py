#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成記憶卡資料檔 data/cards.v1.json。

來源只有一份：points.json、point-locations.v1.json、extra-points.json、
rx-textbook.v1.json、ni-formulas.v1.json，以及董氏 2D 圖集頁內嵌的 dataset。
不手寫卡片內容，全部由既有資料推導；改了來源就重跑本script。

用法：python3 scripts/build_cards.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'

MER_FULL = {
    'LU': '手太陰肺經', 'LI': '手陽明大腸經', 'ST': '足陽明胃經', 'SP': '足太陰脾經',
    'HT': '手少陰心經', 'SI': '手太陽小腸經', 'BL': '足太陽膀胱經', 'KI': '足少陰腎經',
    'PC': '手厥陰心包經', 'TE': '手少陽三焦經', 'GB': '足少陽膽經', 'LR': '足厥陰肝經',
    'GV': '督脈', 'CV': '任脈',
}

cards = []


def add(cid, kind, front, back, tags, ref, source=None):
    front = (front or '').strip()
    back = (back or '').strip()
    if not front or not back:
        return
    card = {'id': cid, 'kind': kind, 'front': front, 'back': back, 'tags': tags, 'ref': ref}
    if source:
        card['source'] = source
    cards.append(card)


def main():
    points = json.loads((DATA / 'points.json').read_text(encoding='utf-8'))['points']
    name_of = {}
    mer_of = {}
    for p in points:
        name_of.setdefault(p['code'], p['name_zh'])
        mer_of.setdefault(p['code'], p['meridian'])

    # 一、361 穴：所屬經脈
    for code, name in name_of.items():
        mer = mer_of[code]
        add(f'ptm:{code}', 'point_meridian', f'{name}　屬於哪一條經',
            MER_FULL.get(mer, mer), ['acu-nexus', '穴位', '經脈'], f'/points/{code}')

    # 二、361 穴：定位（來源：傳統經穴與定位整理稿）
    loc = json.loads((DATA / 'point-locations.v1.json').read_text(encoding='utf-8'))
    for it in loc['items']:
        add(f'ptl:{it["code"]}', 'point_loc', f'{it["name"]}　定位是',
            it['loc'], ['acu-nexus', '穴位', '定位'], f'/points/{it["code"]}')

    # 三、奇穴：大概位置、主治、部位
    extra = json.loads((DATA / 'extra-points.json').read_text(encoding='utf-8'))
    for it in extra['items']:
        num = str(it['num'])
        add(f'exl:{num}', 'extra_loc', f'{it["name"]}　大概位置是', it.get('loc', ''),
            ['acu-nexus', '奇穴', '定位'], f'/extra/{num}')
        add(f'exi:{num}', 'extra_ind', f'{it["name"]}　主治是', it.get('ind', ''),
            ['acu-nexus', '奇穴', '主治'], f'/extra/{num}')
        add(f'exb:{num}', 'extra_block', f'{it["name"]}　屬於哪個部位', it.get('partLabel', ''),
            ['acu-nexus', '奇穴', '部位'], f'/extra/{num}')

    # 四、教材針方：取穴、配穴、加減
    rx = json.loads((DATA / 'rx-textbook.v1.json').read_text(encoding='utf-8'))
    for it in rx['items']:
        head = '·'.join([x for x in (it.get('disease', ''), it.get('pattern', '')) if x])
        rid = it['id']
        main_names = [x for x in (it.get('main') or [])]
        extra_names = [e['name'] for e in (it.get('mainExtra') or [])]
        add(f'rxm:{rid}', 'rx_main', f'{head}　取穴是', '、'.join(main_names + extra_names),
            ['acu-nexus', '針方', '取穴'], f'/rx/{rid}')
        adj = [x for x in (it.get('adjunct') or [])] + [e['name'] for e in (it.get('adjunctExtra') or [])]
        if adj:
            add(f'rxa:{rid}', 'rx_adjunct', f'{head}　配穴是', '、'.join(adj),
                ['acu-nexus', '針方', '配穴'], f'/rx/{rid}')
        mod = (it.get('modify_raw') or '').strip()
        if mod:
            add(f'rxd:{rid}', 'rx_modify', f'{head}　加減是', mod,
                ['acu-nexus', '針方', '加減'], f'/rx/{rid}')

    # 五、倪師針方：分支取穴
    ni = json.loads((DATA / 'ni-formulas.v1.json').read_text(encoding='utf-8'))
    for it in ni['items']:
        for i, br in enumerate(it.get('branches') or []):
            names = [name_of.get(c, c) for c in (br.get('codes') or [])]
            extra_names = [e.get('name', '') for e in (it.get('extra') or [])]
            if not names and not extra_names:
                continue
            add(f'nif:{it["id"]}:{i}', 'rx_ni',
                f'{it.get("condition", "")}（{br.get("when", "")}）　取穴是',
                '、'.join([n for n in names if n] + [n for n in extra_names if n]),
                ['acu-nexus', '倪師針方', '取穴'], f'/rx/{it["id"]}')

    # 五之二、網絡科普方（網站科普層）：與教材方分開標記，不混在同一可信層級
    web = json.loads((DATA / 'rx-web.v1.json').read_text(encoding='utf-8'))
    src_of = {x['id']: x for x in web['sources']}
    for it in web['items']:
        src = src_of.get(it['source'], {})
        type_label = '網絡科普' if it['sourceType'] == 'web' else '診療指南'
        source_line = src.get('raw', '')
        head = '·'.join([x for x in (it['disease'], it['pattern']) if x])
        main_names = [p['name'] for p in it['main']]
        if main_names:
            add(f'wbm:{it["id"]}', 'rx_web_main', f'{head}　取穴是', '、'.join(main_names),
                ['acu-nexus', '針方', type_label], f'/rx/#{it["id"]}', source_line)
        adj_names = [p['name'] for p in it['adjunct']]
        if adj_names:
            add(f'wba:{it["id"]}', 'rx_web_adjunct', f'{head}　配穴是', '、'.join(adj_names),
                ['acu-nexus', '針方', type_label], f'/rx/#{it["id"]}', source_line)

    # 六、董氏奇穴 2D 圖集：穴組與單穴
    atlas = (ROOT / 'site/public/dongshi/index.html').read_text(encoding='utf-8')
    m = re.search(r'<script type="application/json" id="dataset">(.*?)</script>', atlas, re.S)
    ds = json.loads(m.group(1))
    for g in ds['main']:
        back = '｜'.join([x for x in (g.get('tag', ''), g.get('view', '')) if x])
        add(f'dsm:{g["id"]}', 'dongshi_group', f'董氏穴組：{g["name"]}　在哪個部位', back,
            ['acu-nexus', '董氏奇穴', '部位'], f'/dongshi/#{g["id"]}')
    for g in ds['supp']:
        fields = g.get('fields') or {}
        back = '；'.join([f'{k}：{v}' for k, v in fields.items() if v]) if isinstance(fields, dict) else str(fields)
        if not back:
            back = g.get('view', '')
        add(f'dss:{g["id"]}', 'dongshi_single', f'董氏單穴：{g["name"]}', back,
            ['acu-nexus', '董氏奇穴', '單穴'], f'/dongshi/#{g["id"]}')

    # 去重（同 id 只留第一張）並統計
    seen = set()
    uniq = []
    for c in cards:
        if c['id'] in seen:
            continue
        seen.add(c['id'])
        uniq.append(c)

    counts = {}
    for c in uniq:
        counts[c['kind']] = counts.get(c['kind'], 0) + 1

    doc = {
        'dataset': 'acu-nexus study cards',
        'version': '1.0',
        'source': ('由 data/points.json、data/point-locations.v1.json、data/extra-points.json、'
                   'data/rx-textbook.v1.json、data/rx-web.v1.json、data/ni-formulas.v1.json 與 site/public/dongshi/index.html '
                   '內嵌圖集資料生成；卡面文字全部取自上述來源，未改寫。'),
        'note': 'front 為題幹、back 為答案，皆為中文；tags 供 Anki 篩選；ref 指向站內位置或圖集深連結。',
        'fields': 'id / kind / front / back / tags[] / ref / source（選填，方卡記出處原文）',
        'counts': counts,
        'total': len(uniq),
        'cards': uniq,
    }
    out = DATA / 'cards.v1.json'
    out.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'寫出 {out.name}：{len(uniq)} 張', counts)
    return 0


if __name__ == '__main__':
    sys.exit(main())
