#!/usr/bin/env python3
"""由 data/ni-formulas.v1.json 產出站內靜態表 site/src/ui/ni-formulas.ts。

規則與教材針方一致：
- 顯示文字一律存簡體，繁中模式由前端即時轉回。
- 穴名已在校驗階段轉成 361 穴碼；模型沒有落點的奇穴（安眠）留在 extra，只顯示名稱、不可跳。
- 方為取穴摘記，不含刺法深度與操作順序，不作臨床指引。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data' / 'ni-formulas.v1.json'
OUT = ROOT / 'site' / 'src' / 'ui' / 'ni-formulas.ts'


def main() -> None:
    doc = json.loads(SRC.read_text(encoding='utf-8'))
    items = doc['items']
    lines = [
        '// 倪師針方靜態表：由 scripts/build_ni_static.py 自 data/ni-formulas.v1.json 生成，請勿手改。',
        '// 來源：倪海厦《人紀·針灸》公開整理稿；使用者整理的師承學習索引 11 條。',
        '// 僅摘錄病症條件、取穴組成與出處節頁；不含進針角度、深度、操作順序，亦不作療效陳述。',
        '',
        'export interface NiBranch { when: string; codes: string[] }',
        'export interface NiExtra { name: string; code: string }',
        '',
        'export interface NiFormula {',
        '  id: string;',
        '  section: string;',
        '  condition: string;',
        '  branches: NiBranch[];',
        '  extra: NiExtra[];',
        '  note: string;',
        '  ref: string;',
        '  page: string;',
        '}',
        '',
        'export const NI_FORMULAS: NiFormula[] = [',
    ]
    for it in items:
        lines.append('  {')
        lines.append(f'    id: {json.dumps(it["id"])},')
        lines.append(f'    section: {json.dumps(it["section"], ensure_ascii=False)},')
        lines.append(f'    condition: {json.dumps(it["condition"], ensure_ascii=False)},')
        br = ', '.join(
            '{ when: %s, codes: [%s] }' % (
                json.dumps(b['when'], ensure_ascii=False),
                ', '.join(json.dumps(c) for c in b['codes']),
            ) for b in it['branches']
        )
        lines.append(f'    branches: [{br}],')
        ex = ', '.join(
            '{ name: %s, code: %s }' % (
                json.dumps(e['name'], ensure_ascii=False), json.dumps(e['code'], ensure_ascii=False))
            for e in it['extra']
        )
        lines.append(f'    extra: [{ex}],')
        lines.append(f'    note: {json.dumps(it["note"], ensure_ascii=False)},')
        lines.append(f'    ref: {json.dumps(it["ref"], ensure_ascii=False)},')
        lines.append(f'    page: {json.dumps(it["page"], ensure_ascii=False)},')
        lines.append('  },')
    lines += ['];', '', '/** 該方所有分支的穴碼聯集（亮燈與隔離用）。 */',
              'export function niCodes(f: NiFormula): string[] {',
              '  const out: string[] = [];',
              '  for (const b of f.branches) for (const c of b.codes) if (!out.includes(c)) out.push(c);',
              '  return out;',
              '}', '']
    OUT.write_text('\n'.join(lines), encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}：{len(items)} 方，{OUT.stat().st_size} bytes')


if __name__ == '__main__':
    main()
