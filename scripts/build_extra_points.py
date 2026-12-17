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

def add(num, name, code, kind, part, fen, side, ind, page, members, explicit=False):
    DEFS.append(dict(num=num, name=name, code=code, kind=kind, part=part, fen=fen,
                     side=side, ind=ind, page=page, members=members, explicit=explicit))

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

# ================= 上肢部（教材 119–121／144–146） =================
LI15 = anchor('肩髃')
HT1 = anchor('极泉')
TE10 = anchor('天井')
LI11 = anchor('曲池')
LU9 = anchor('太渊')
PC6 = anchor('内关')
LI4 = anchor('合谷')
TE3 = anchor('中渚')
SI3 = anchor('后溪')
LU11 = anchor('少商')
LI1 = anchor('商阳')
PC9 = anchor('中冲')
TE1 = anchor('关冲')
SI1 = anchor('少泽')
TE4 = anchor('阳池')


def both(lab, base):
    """左右成對的成員，名帶左／右。"""
    return [(lab + '左', base, True), (lab + '右', [-base[0], base[1], base[2]], True)]


# 23 肩前：腋前皺襞頂端到肩髃的連線中點
axilla_front = [HT1[0] - 9, HT1[1] + 39, HT1[2] + 24]
sp = mid(axilla_front, LI15)
add(23, '肩前', '教材未列', 'one', 'upperArm', '四四', 'B', '肩臂痛、手臂不能上舉。', '119／144',
    both('肩前', sp), explicit=True)
# 24 肘尖：尺骨鷹嘴尖端
add(24, '肘尖', 'EX-UE1', 'one', 'upperArm', '四四', 'B', '瘰癧、癰疽、腸癰。', '119／144',
    both('肘尖', [TE10[0] - 2, TE10[1] - 14, TE10[2] - 10]), explicit=True)
# 25 二白：腕上 4 寸，橈側腕屈肌腱兩旁，每臂兩點
fcr_x = (LU9[0] + PC6[0]) / 2           # 橈側腕屈肌腱
erbai_y = LU9[1] + 85                   # 腕上 4 寸
add(25, '二白', 'EX-UE2', 'group', 'forearm', '三三', 'B', '痔疾、脫肛、前臂痛、胸脅痛。', '119／144',
    both('二白·橈側', [fcr_x + 4, erbai_y, LU9[2] - 1]) +
    both('二白·尺側', [fcr_x - 7, erbai_y, LU9[2] + 4]), explicit=True)
# 26 中魁：中指近側指間關節背側中央
add(26, '中魁', 'EX-UE4', 'one', 'hand', '二二', 'B', '脘脹、嘔吐、食慾不振、呃逆等脾胃病證。', '119–120／144–145',
    both('中魁', [PC9[0] + 1, PC9[1] + 24, PC9[2] - 58]), explicit=True)
# 27 大骨空：拇指指間關節背側中央
add(27, '大骨空', 'EX-UE5', 'one', 'hand', '二二', 'B', '眼痛、迎風流淚、目翳；吐瀉；衄血。', '120／145',
    both('大骨空', [LU11[0] - 2, LU11[1] + 21, LU11[2] - 18]), explicit=True)
# 28 小骨空：小指近側指間關節背側中央
add(28, '小骨空', 'EX-UE6', 'one', 'hand', '二二', 'B', '眼痛、迎風流淚、目翳；指關節痛。', '120／145',
    both('小骨空', [SI1[0] + 2, SI1[1] + 14, SI1[2] - 34]), explicit=True)
# 29 腰痛點：第 2、3 掌骨間與第 4、5 掌骨間，腕背與掌指關節之間中段
add(29, '腰痛點', 'EX-UE7', 'group', 'hand', '二二', 'B', '急性腰扭傷。', '120／145',
    both('腰痛點·2-3掌骨', [LI4[0] - 7, LI4[1] - 6, LI4[2] - 4]) +
    both('腰痛點·4-5掌骨', [TE3[0] + 4, TE3[1] + 27, TE3[2] - 3]), explicit=True)
# 30 外勞宮：第 2、3 掌骨間，掌指關節往腕側的凹陷
add(30, '外勞宮', 'EX-UE8', 'one', 'hand', '二二', 'B', '落枕；手臂腫痛；臍風。', '120／145',
    both('外勞宮', [LI4[0] - 8, LI4[1] - 16, LI4[2] - 2]), explicit=True)
# 31 八邪：五指間四個指蹼，近紅白肉際背側；雙手八點
add(31, '八邪', 'EX-UE9', 'group', 'hand', '二二', 'B', '手背腫痛、手指麻木；煩熱、眼痛、毒蛇咬傷。', '120／145',
    both('八邪·第1蹼', [322, 760, 44]) + both('八邪·第2蹼', [300, 746, 38]) +
    both('八邪·第3蹼', [270, 750, 38]) + both('八邪·第4蹼', [240, 760, 40]), explicit=True)
# 32 四縫：食、中、無名、小指近側指間關節掌側橫紋中央；一手四點
add(32, '四縫', 'EX-UE10', 'group', 'hand', '二二', 'B', '小兒疳積、百日咳。', '120／145',
    both('四縫·食指', [LI1[0] - 4, LI1[1] + 16, LI1[2] - 18]) +
    both('四縫·中指', [PC9[0] + 1, PC9[1] + 23, PC9[2] - 30]) +
    both('四縫·無名', [TE1[0] + 2, TE1[1] + 20, TE1[2] - 30]) +
    both('四縫·小指', [SI1[0] + 2, SI1[1] + 13, SI1[2] - 16]), explicit=True)
# 33 十宣：十指尖，接近指甲游離緣
add(33, '十宣', 'EX-UE11', 'group', 'hand', '二二', 'B', '昏迷、癲癇、高熱、咽喉腫痛、手指麻木。', '121／146',
    both('十宣·拇指', [LU11[0] + 2, LU11[1] + 12, LU11[2] - 6]) +
    both('十宣·食指', [LI1[0] + 1, LI1[1] - 8, LI1[2] - 2]) +
    both('十宣·中指', [PC9[0] - 1, PC9[1] - 6, PC9[2] - 2]) +
    both('十宣·無名', [TE1[0] + 1, TE1[1] - 7, TE1[2] - 2]) +
    both('十宣·小指', [SI1[0] + 1, SI1[1] - 6, SI1[2] + 2]), explicit=True)

# ================= 下肢部（教材 121–122／146–147） =================
ST35 = anchor('犊鼻')
SP10 = anchor('血海')
SP9 = anchor('阴陵泉')
GB34 = anchor('阳陵泉')
ST36 = anchor('足三里')
ST44 = anchor('内庭')
LR2 = anchor('行间')
GB43 = anchor('侠溪')

# 34 鶴頂：髕骨上緣中點上方的凹陷
add(34, '鶴頂', 'EX-LE2', 'one', 'knee', '十三', 'B', '膝痛、足脛無力、下肢癱瘓。', '121／146',
    both('鶴頂', [ST35[0] - 9, ST35[1] + 54, ST35[2] + 12]), explicit=True)
# 35 百蟲窩：髕底內側端上方（血海上 1 寸）
add(35, '百蟲窩', 'EX-LE3', 'one', 'thigh', '八八', 'B', '蟲積、風濕癢疹、下部生瘡。', '121／146',
    both('百蟲窩', [SP10[0] - 3, SP10[1] + 21, SP10[2] + 1]), explicit=True)
# 36 內膝眼：髕韌帶內側凹陷中央
add(36, '內膝眼', 'EX-LE4', 'one', 'knee', '十三', 'B', '膝痛、腿痛、腳氣。', '121／146',
    both('內膝眼', [ST35[0] - 27, ST35[1] - 4, ST35[2] + 3]), explicit=True)
# 37 膽囊：腓骨小頭的正下方
add(37, '膽囊', 'EX-LE6', 'one', 'lowerLeg', '七七', 'B', '膽囊炎、膽石症、膽道蛔蟲症、膽絞痛；下肢痿痺。', '121／146',
    both('膽囊', [GB34[0] + 2, GB34[1] - 19, GB34[2] + 3]), explicit=True)
# 38 闌尾：足三里下 2 寸，靠脛骨前嵴外側
add(38, '闌尾', 'EX-LE7', 'one', 'lowerLeg', '七七', 'B', '闌尾炎、消化不良；下肢痿痺。', '122／147',
    both('闌尾', [ST36[0] + 1, ST36[1] - 42, ST36[2] - 3]), explicit=True)
# 39 八風：五趾間四個趾蹼，近紅白肉際背側；雙足八點
add(39, '八風', 'EX-LE10', 'group', 'foot', '五五', 'B', '足跗腫痛、趾痛、毒蛇咬傷、腳氣。', '122／147',
    both('八風·第1蹼', [LR2[0] + 2, LR2[1] - 9, LR2[2] - 3]) +
    both('八風·第2蹼', [ST44[0] + 1, ST44[1] - 9, ST44[2] - 3]) +
    both('八風·第3蹼', [GB43[0] - 12, GB43[1] - 7, GB43[2] + 8]) +
    both('八風·第4蹼', [GB43[0] + 1, GB43[1] - 9, GB43[2] - 2]), explicit=True)
# 40 獨陰：第二趾底面，遠側趾間關節中點
add(40, '獨陰', 'EX-LE11', 'one', 'foot', '五五', 'B', '胞衣不下、月經不調、疝氣；胸脅痛、卒心痛、嘔吐。', '122／147',
    both('獨陰', [ST44[0] - 1, ST44[1] - 12, ST44[2] - 22]), explicit=True)

# 41 印堂：兩眉頭內側端之間的中點。教材第十五節未收，國標列於督脈（GV29），此處按經外奇穴另立
add(41, '印堂', 'EX-HN3', 'one', 'head', '十十', 'M', '頭痛、眩暈、鼻淵、鼻衄、失眠、小兒驚風。', '國標 GV29（教材本節未收）', [
    ('印堂', [0, 1609, 97], True),
])

# ---------- 展開成員並投射 ----------
rows = []
warn = []
for d in DEFS:
    if d.get('explicit'):
        # 四肢穴組：成員自帶側別與座標，不鏡像
        for label, approx, do_snap in d['members']:
            if do_snap:
                pos, dist, ok = snap(approx)
                if not ok:
                    warn.append(f"{d['name']}/{label} 未收斂 {dist:.1f}mm 原始 {approx}")
            else:
                pos, dist = [round(v, 1) for v in approx], 0.0
            side = 'M' if abs(approx[0]) < 3 else ('L' if approx[0] > 0 else 'R')
            rows.append(dict(
                num=d['num'], group=d['name'], code=d['code'], kind=d['kind'], part=d['part'],
                fen=d['fen'], side=side, member=label, x=pos[0], y=pos[1], z=pos[2],
                snap_dist=round(dist, 1), ind=d['ind'], page=d['page'],
            ))
        continue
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
