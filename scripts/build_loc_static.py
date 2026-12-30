#!/usr/bin/env python3
"""由 data/point-locations.v1.json 產出 site/src/ui/point-loc.ts（361 穴定位句）。

- 只帶 code／name／mer／loc，供「穴名→定位句」題型出題與方卡對照。
- 顯示文字一律存簡體，繁中由 toHant 即時轉回。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site' / 'src' / 'ui' / 'point-loc.ts'


def jstr(v) -> str:
    return json.dumps(v, ensure_ascii=False)


doc = json.loads((ROOT / 'data' / 'point-locations.v1.json').read_text(encoding='utf-8'))
items = doc['items']
mers = sorted({it['mer'] for it in items})

lines = [
    '// 361 穴定位句靜態表：由 scripts/build_loc_static.py 自 data/point-locations.v1.json 生成，請勿手改。',
    '// 來源：梁繁榮、王華主編《針灸學》新世紀第五版第 3 章紙本 31–109 頁，依 GB/T 12346—2021 校訂。',
    '// 只列體表定位；不含刺法深度、角度與主治，不作臨床針刺指引。',
    '',
    'export interface PointLoc {',
    '  code: string;',
    '  name: string;',
    '  mer: string;',
    '  loc: string;',
    '}',
    '',
    f'export const POINT_LOC: PointLoc[] = [',
]
for it in items:
    lines.append('  { ' + ', '.join(f'{k}: {jstr(it[k])}' for k in ('code', 'name', 'mer', 'loc')) + ' },')
lines += ['];', '', f'export const LOC_MERIDIANS: string[] = {jstr(mers)};', '']
OUT.write_text('\n'.join(lines), encoding='utf-8')
print(f'寫入 {OUT.relative_to(ROOT)}：{len(items)} 穴、{len(mers)} 經')
