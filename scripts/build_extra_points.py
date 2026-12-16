# -*- coding: utf-8 -*-
"""奇穴落點：以教材定位描述 + 鄰近經穴座標推算近似點，再投射到皮膚網格。
輸出 data/extra-points.v1.csv（含每成員一列）與同名 .json。
本批：頭頸 13、胸腹 2、背腰 7（夾脊 24 對）。
"""
import json, csv, math, sys
import numpy as np
import trimesh

ROOT = '/home/user/Doubao/chats/38457890014743298/acu361'
pts = json.load(open(f'{ROOT}/data/points.json', encoding='utf-8'))
P = pts['points'] if isinstance(pts, dict) and 'points' in pts else pts
A = {}
for p in P:
    k = (p['name_zh'], p['side'])
    A.setdefault(k, p['pos'])
    A.setdefault((p['name_zh'], 'any'), p['pos'])

def anchor(name, side='L'):
    return list(A.get((name, side)) or A[(name, 'any')])

def mid(a, b):
    return [(a[i] + b[i]) / 2 for i in range(3)]

def shift(p, d):
    return [p[i] + d[i] for i in range(3)]

# ---------- 皮膚網格 ----------
skin = trimesh.load(f'{ROOT}/data/body/skin.glb', force='scene').to_mesh()
print('skin', len(skin.vertices), len(skin.faces), file=sys.stderr)

def snap(p, maxd=45.0):
    """把近似點投到最近皮膚表面；超過 maxd 視為未收斂。"""
    q = np.array([p], dtype=float)
    cp, dist, _ = trimesh.proximity.closest_point(skin, q)
    d = float(dist[0])
    out = [round(float(x), 1) for x in cp[0]]
    return out, d, d <= maxd

# ---------- 條目定義 ----------
# 每列：num, name, code, kind('one'|'group'), part, fen, side('B'|'M'), ind, page
# members: (label, approx, snap?)
DEFS = []

def add(num, name, code, kind, part, fen, side, ind, page, members):
    DEFS.append(dict(num=num, name=name, code=code, kind=kind, part=part, fen=fen,
                     side=side, ind=ind, page=page, members=members))

HV = anchor('百会', 'M')
TEMPLES = anchor('瞳子髎')
SIZHU = anchor('丝竹空')
CUANZHU = anchor('攒竹')
YIFENG = anchor('翳风')
FENGCHI = anchor('风池')
JIAOSUN = anchor('角孙')
TE21 = anchor('耳门')
ST6 = anchor('颊车')
CHENGJIANG = anchor('承浆')
CHENGQI = anchor('承泣')
YINGXIANG = anchor('迎香')
GV14 = anchor('大椎', 'M')

# 1 四神聰：百會前後左右各 1 寸（頭部 1 寸約 15 mm 曲面近似）
add(1, '四神聰', 'EX-HN1', 'group', 'head', '十十', 'B', '頭痛、眩暈、失眠等神志病、目疾。', '114–115／139–140', [
    ('前', shift(HV, [0, 0, 15]), True),
    ('後', shift(HV, [0, 0, -15]), True),
    ('左', shift(HV, [15, 0, 0]), True),
    ('右', shift(HV, [-15, 0, 0]), True),
])
# 2 魚腰：眉毛中央
y1 = mid(CUANZHU, SIZHU)
add(2, '魚腰', 'EX-HN4', 'one', 'head', '十十', 'B', '眉稜骨痛、眼瞼顫動或下垂、目赤腫痛、目翳、口眼歪斜。', '115／140', [
    ('左', [y1[0], y1[1] + 3, y1[2] + 4], True),
])
# 3 太陽：眉梢與外眼角之間向後約一橫指凹陷
t0 = mid(TEMPLES, SIZHU)
add(3, '太陽', 'EX-HN5', 'one', 'head', '九九', 'B', '頭痛、目疾、面癱。', '115／140', [
    ('左', [t0[0] + 4, t0[1] - 6, t0[2] - 16], True),
])
# 4 耳尖：外耳輪最高點
add(4, '耳尖', 'EX-HN6', 'one', 'head', '九九', 'B', '目疾、頭痛、咽喉腫痛。', '115／140', [
    ('左', [JIAOSUN[0] + 2, JIAOSUN[1] + 12, JIAOSUN[2] + 6], True),
])
# 5 球後：眶下緣外四分之一與內四分之三交界
add(5, '球後', 'EX-HN7', 'one', 'head', '十十', 'B', '目疾。', '115–116／140–141', [
    ('左', [CHENGQI[0] + 8, CHENGQI[1] + 14, CHENGQI[2] + 2], True),
])
# 6 上迎香：鼻翼軟骨與鼻甲交界，近鼻唇溝上端
add(6, '上迎香', 'EX-HN8', 'one', 'head', '十十', 'B', '鼻淵、鼻部疔瘡。', '116／141', [
    ('左', [abs(YINGXIANG[0]) - 1, YINGXIANG[1] + 10, YINGXIANG[2] + 12], True),
])
# 7-8 金津／玉液：舌下兩側靜脈，口內，不投皮
add(7, '金津', 'EX-HN12', 'one', 'head', '十十', 'M', '舌強腫、口瘡、喉痺、失語；消渴、嘔吐、腹瀉。', '116／141', [
    ('金津', [6, CHENGJIANG[1] + 8, CHENGJIANG[2] - 22], False),
])
add(8, '玉液', 'EX-HN13', 'one', 'head', '十十', 'M', '舌強腫、口瘡、喉痺、失語；消渴、嘔吐、腹瀉。', '116／141', [
    ('玉液', [-6, CHENGJIANG[1] + 8, CHENGJIANG[2] - 22], False),
])
# 9 夾承漿：承漿左右旁開
add(9, '夾承漿', '教材未列', 'one', 'head', '十十', 'B', '口歪、齒齦腫痛。', '116／141', [
    ('左', [CHENGJIANG[0] + 10, CHENGJIANG[1] - 2, CHENGJIANG[2] + 2], True),
])
# 10 牽正：耳垂前方壓痛處
add(10, '牽正', '教材未列', 'one', 'head', '九九', 'B', '口歪、口瘡。', '116／141', [
    ('左', [ST6[0] + 5, ST6[1] - 4, ST6[2] - 10], True),
])
# 11 翳明：翳風後方
add(11, '翳明', 'EX-HN14', 'one', 'head', '九九', 'B', '頭痛、眩暈、失眠、目疾、耳鳴。', '116／141', [
    ('左', [YIFENG[0] + 2, YIFENG[1] + 1, YIFENG[2] - 13], True),
])
# 12 頸百勞：C7 棘突上方旁開稍外
add(12, '頸百勞', 'EX-HN15', 'one', 'head', '九九', 'B', '頸項強痛、咳嗽、氣喘、骨蒸潮熱、盜汗、自汗、瘰癧。', '117／142', [
    ('左', [24, GV14[1] + 12, GV14[2] + 5], True),
])
# 13 安眠：翳風與風池連線中點
am = mid(YIFENG, FENGCHI)
add(13, '安眠', '教材未列', 'one', 'head', '九九', 'B', '失眠、頭痛、眩暈、心悸、癲狂。', '117／142', [
    ('左', [am[0], am[1], am[2] - 2], True),
])
# 14 子宮：臍下 4 寸、旁開 3 寸
qihai = anchor('气海', 'M')
guanyuan = anchor('关元', 'M')
shenque = anchor('神阙', 'M')
st25 = anchor('天枢')
y4 = guanyuan[1] - (shenque[1] - guanyuan[1]) / 3.0
add(14, '子宮', 'EX-CA1', 'one', 'chestAbdomen', '十二', 'B', '陰挺、月經不調、痛經、崩漏、不孕。', '117／142', [
    ('左', [st25[0] * 1.5, y4, st25[2] - 14], True),
])
# 15 三角灸：以兩口角間距為邊長，臍為頂點向下作等邊三角形的底邊兩角
mouth = 2 * abs(anchor('地仓')[0])
add(15, '三角灸', '教材未列', 'one', 'chestAbdomen', '十二', 'B', '疝氣、腹痛。', '117／142', [
    ('左', [mouth / 2, shenque[1] - mouth * 0.87, shenque[2] + 2], True),
    ('右', [-mouth / 2, shenque[1] - mouth * 0.87, shenque[2] + 2], True),
])

# 17 夾脊：頸 C2–C7 加胸 T1–L5；y/z 取督脈實測與內插
SPINE = [
    ('C2', 1521, -68), ('C3', 1506, -72), ('C4', 1491, -76), ('C5', 1476, -82), ('C6', 1461, -88), ('C7', 1446.2, -94.6),
    ('T1', 1423.5, -102.2), ('T2', 1398, -108), ('T3', 1372.7, -113.0), ('T4', 1347, -115), ('T5', 1315, -116), ('T6', 1282.6, -119.8),
    ('T7', 1250.5, -116.1), ('T8', 1223, -115), ('T9', 1195.8, -105.6), ('T10', 1164.0, -99.2), ('T11', 1132.5, -92.6), ('T12', 1104, -89),
    ('L1', 1076.0, -87.4), ('L2', 1048.3, -87.8), ('L3', 1022, -91), ('L4', 995.3, -94.8), ('L5', 963, -100),
]
jjm = []
for lab, y, z in SPINE:
    jjm.append((lab + '左', [12, y, z], True))
    jjm.append((lab + '右', [-12, y, z], True))
add(17, '夾脊', 'EX-B2', 'group', 'backWaist', '十一', 'B',
    '上胸段對應心肺與上肢；下胸段對應脾胃肝膽；腰段對應腎、腰腹及下肢病證。', '117–118／142–143', jjm)

# 16 定喘：C7 棘突下旁開 0.5 寸
add(16, '定喘', 'EX-B1', 'one', 'backWaist', '十一', 'B', '哮喘、咳嗽、肩背痛、落枕。', '117／142', [
    ('左', [12, GV14[1] - 2, GV14[2] + 2], True),
])
# 18 胃脘下俞：T8 棘突下旁開 1.5 寸
add(18, '胃脘下俞', 'EX-B3', 'one', 'backWaist', '十一', 'B', '胃痛、腹痛、胸脅痛、消渴。', '118／143', [
    ('左', [32, 1223, -122], True),
])
# 19 痞根：L1 棘突下旁開 3.5 寸
add(19, '痞根', 'EX-B4', 'one', 'backWaist', '十一', 'B', '痞塊、癥瘕、疝氣、腰痛。', '118／143', [
    ('左', [72, 1076.0, -78], True),
])
# 20 腰眼：L4 棘突下左右外側凹陷
add(20, '腰眼', 'EX-B7', 'one', 'backWaist', '十一', 'B', '腰痛、月經不調、帶下、虛勞。', '118／143', [
    ('左', [72, 995.3, -80], True),
])
# 21 十七椎：L5 棘突下凹陷
add(21, '十七椎', 'EX-B8', 'one', 'backWaist', '十一', 'M', '腰腿痛、下肢癱瘓、崩漏、痛經、月經不調、小便不利。', '118／143', [
    ('十七椎', [0, 963, -100], True),
])
# 22 腰奇：尾骨尖上方、兩骶角間凹陷
add(22, '腰奇', 'EX-B9', 'one', 'backWaist', '十一', 'M', '癲癇、頭痛、失眠、便秘。', '118–119／143–144', [
    ('腰奇', [0, 822, -118], True),
])

# ---------- 展開成員並投射 ----------
rows = []
warn = []
for d in DEFS:
    for label, approx, do_snap in d['members']:
        sides = [1, -1] if (d['side'] == 'B' and '-x' not in label) else [1]
        # 左右成對：與門派批量匯入同構，B＝雙側
        bases = [[approx[0], approx[1], approx[2]]]
        if d['side'] == 'B' and d['kind'] == 'one':
            bases = [[approx[0], approx[1], approx[2]], [-approx[0], approx[1], approx[2]]]
            labs = [d['name'] + '左', d['name'] + '右']
        elif d['side'] == 'B' and d['kind'] == 'group' and d['num'] not in (1, 17):
            bases = [[approx[0], approx[1], approx[2]], [-approx[0], approx[1], approx[2]]]
            labs = [label, label]
        elif d['num'] in (1, 15):
            bases = [[approx[0], approx[1], approx[2]]]
            labs = [label]
        else:
            labs = [label]
        # 四神聰左右點已在成員內給定
        if d['num'] == 1:
            bases = [[approx[0], approx[1], approx[2]]]
            labs = [label]
        for base, lb in zip(bases, labs):
            if do_snap:
                pos, dist, ok = snap(base)
                if not ok:
                    warn.append(f"{d['name']}/{lb} 未收斂 {dist:.1f}mm 原始 {base}")
            else:
                pos, dist = [round(v, 1) for v in base], 0.0
            side = 'M' if base[0] == 0 or abs(base[0]) < 3 else ('L' if base[0] > 0 else 'R')
            rows.append(dict(
                num=d['num'], group=d['name'], code=d['code'], kind=d['kind'], part=d['part'],
                fen=d['fen'], side=side, member=lb, x=pos[0], y=pos[1], z=pos[2],
                snap_dist=round(dist, 1), ind=d['ind'], page=d['page'],
            ))

out = f'{ROOT}/data/extra-points.v1.csv'
with open(out, 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.DictWriter(f, fieldnames=['num', 'group', 'code', 'kind', 'part', 'fen', 'side',
                                      'member', 'x', 'y', 'z', 'snap_dist', 'ind', 'page'])
    w.writeheader()
    w.writerows(rows)
json.dump(rows, open(f'{ROOT}/data/extra-points.v1.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('成員點數', len(rows))
print('警告', len(warn))
for x in warn[:10]:
    print(' ', x)
