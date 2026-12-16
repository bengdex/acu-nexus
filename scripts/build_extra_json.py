# -*- coding: utf-8 -*-
"""把算好的奇穴成員點整理成站點可載入的 extra-points.json（按部位分塊）。
用法：python3 scripts/build_extra_json.py head_neck [chest_abdomen back ...]
每次只寫入指定塊；已有其他塊會保留並合併。
"""
import csv, json, sys, pathlib

ROOT = pathlib.Path('/home/user/Doubao/chats/38457890014743298/acu361')
CSV = ROOT / 'data/extra-points.v1.csv'
OUT = ROOT / 'data/extra-points.json'

# 塊名 → 部位 id 與顯示名
BLOCKS = {
    'head_neck': ('head', '頭頸部'),
    'chest_abdomen': ('chestAbdomen', '胸腹部'),
    'back': ('backWaist', '背部'),
    'upper_limb': ('hand', '上肢部'),
    'lower_limb': ('foot', '下肢部'),
}
# 上肢跨 hand/forearm/upperArm，下肢跨 thigh/knee/lowerLeg/foot，用額外映射
LIMB = {
    'upper_limb': ('hand', 'forearm', 'upperArm'),
    'lower_limb': ('thigh', 'knee', 'lowerLeg', 'foot'),
}

def main():
    want = sys.argv[1:] or ['head_neck']
    rows = list(csv.DictReader(open(CSV, encoding='utf-8-sig')))
    for w in want:
        assert w in BLOCKS, w

    old = {'items': [], 'blocks': []}
    if OUT.exists():
        old = json.load(open(OUT, encoding='utf-8'))

    for b in want:
        part = BLOCKS[b][0]
        parts = LIMB.get(b, (part,))
        sel = [r for r in rows if r['part'] in parts]
        # 按 num 分組
        order, groups = [], {}
        for r in sel:
            if r['num'] not in groups:
                groups[r['num']] = []
                order.append(r['num'])
            groups[r['num']].append(r)

        items = []
        for num in order:
            rs = groups[num]
            head = rs[0]
            mem = []
            for r in rs:
                mem.append({
                    'label': r['member'],
                    'side': r['side'],
                    'pos': [float(r['x']), float(r['y']), float(r['z'])],
                })
            item = {
                'num': int(num),
                'name': head['group'],
                'code': head['code'],
                'kind': head['kind'],
                'part': head['part'],
                'fen': head['fen'],
                'ind': head['ind'],
                'page': head['page'],
                'members': mem,
            }
            # 區域：四神聰圍方、三角灸三角、夾脊縱帶
            if head['group'] == '三角灸':
                item['area'] = {'shape': 'polygon',
                                'pts': [[0, 1020.1, 112.0], mem[0]['pos'], mem[1]['pos']],
                                'color': '#8e3fbf'}
            elif head['group'] == '夾脊':
                line = []
                for m in mem:
                    if m['label'].endswith('左'):
                        line.append([0.0, m['pos'][1], m['pos'][2]])
                item['area'] = {'shape': 'band', 'pts': line, 'width': 24, 'color': '#8e3fbf'}
            items.append(item)

        old['items'] = [x for x in old['items'] if x['num'] not in {i['num'] for i in items}]
        old['items'].extend(items)
        old['blocks'] = sorted(set(old.get('blocks', [])) | {b})

    doc = {
        'dataset': '針灸學·常用經外奇穴',
        'source': '梁繁榮、王華主編《針灸學》新世紀第五版，中國中醫藥出版社，2021，第三章第十五節，紙本 114–122 頁（掃描 PDF 139–147）',
        'note': '定位為讀書與 3D 分區使用的概略位置，不作臨床下針定位。主治為教材傳統用途摘述，不代表療效或就醫建議。',
        'version': '1',
        'blocks': old['blocks'],
        'items': sorted(old['items'], key=lambda x: x['num']),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    json.dump(doc, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = sum(len(i['members']) for i in doc['items'] if i['num'] in {x['num'] for x in items})
    print(f'塊 {want} → 條目 {len(items)}，成員點 {n}，累計條目 {len(doc["items"])}')

if __name__ == '__main__':
    main()
