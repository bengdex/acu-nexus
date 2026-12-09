#!/usr/bin/env python3
"""產生 site/src/ui/han-convert-data.ts：繁簡字對照表。

來源：OpenCC 的 STCharacters.txt / STPhrases.txt（SIL OFL / Apache-2.0 授權的開放字表）。
只取一對一映射（一字多繁的歧義字交給 AMBIG 人工決策），避免自動選字選錯。
用法（在 repo 根目錄）：
    python3 scripts/gen_han_convert.py
"""
import glob
import os
import sys

try:
    import opencc
except ImportError:
    sys.exit('需要 opencc-python-reimplemented：pip install opencc-python-reimplemented')

BASE = os.path.dirname(opencc.__file__)


def read_dict(name):
    """回傳 {字: [候選, ...]}；詞表則回傳 {詞: 譯文}（僅唯一譯文）。"""
    path = glob.glob(f'{BASE}/**/{name}.txt', recursive=True)[0]
    chars, phrases = {}, {}
    for line in open(path, encoding='utf8'):
        if line.startswith('#') or not line.strip():
            continue
        parts = line.rstrip('\n').split('\t')
        key, vals = parts[0], parts[1].split()
        if len(key) == 1:
            chars[key] = vals
        elif len(vals) == 1 and 2 <= len(key) <= 6:
            phrases[key] = vals[0]
    return chars, phrases


# 歧義字在本專案語境下的固定選擇：值為 None 表示保留原字不轉。
AMBIG = {
    '了': None, '只': None, '台': None, '里': None, '谷': None, '面': None,
    '制': None, '干': None, '系': None, '表': None, '板': None, '梁': None,
    '欲': None, '注': None, '游': None, '致': None, '舍': None, '朱': None,
    '曲': None, '旋': None, '昆': None, '症': None, '周': None, '卷': None,
    '吃': None, '同': None, '向': None, '回': None, '困': None, '夫': None,
    '它': None, '家': None, '局': None, '岩': None, '巨': None, '布': None,
    '席': None, '幸': None, '庵': None, '弦': None, '彩': None, '念': None,
    '恤': None, '愈': None, '戚': None, '才': None, '扎': None, '托': None,
    '扣': None, '折': None, '抵': None, '拐': None, '挂': None, '挨': None,
    '挽': None, '搜': None, '暗': None, '朴': None, '杆': None, '杯': None,
    '杰': None, '核': None, '沈': None, '沾': None, '泛': None, '涂': None,
    '淀': None, '漓': None, '熏': None, '玩': None, '璇': None, '皂': None,
    '矩': None, '私': None, '秋': None, '筑': None, '胄': None, '背': None,
    '致': None, '芸': None, '苔': None, '苹': None, '荐': None, '蒙': None,
    '蔑': None, '蚝': None, '蜡': None, '蝎': None, '袅': None, '裥': None,
    '跖': None, '辟': None, '酸': None, '郁': None, '钥': None, '钫': None,
    '镋': None, '镎': None, '镢': None, '雕': None, '鹇': None, '亘': None,
    '仿': None, '佛': None, '俊': None, '修': None, '借': None, '克': None,
    '冬': None, '凌': None, '出': None, '刮': None, '千': None, '卜': None,
    '咨': None, '咽': None, '哄': None, '噪': None, '夫': None, '奸': None,
    '娘': None, '家': None, '尝': None, '尸': None, '岳': None, '帘': None,
    '弥': None, '彩': None, '征': None, '御': None, '志': None, '愿': None,
    '掉': None, '昆': None, '朱': None, '松': '鬆', '脏': '臟', '赞': '贊',
    '鉴': '鑑', '钟': '鐘', '链': '鏈', '闲': '閒', '须': '須', '饥': '飢',
    '并': '並', '当': '當', '尽': '盡', '团': '團', '坛': '壇', '汇': '匯',
    '发': '發', '复': '復', '准': '準', '冲': '衝', '几': '幾', '云': '雲',
    '广': '廣', '宁': '寧', '历': '歷', '参': '參', '术': '術', '极': '極',
    '签': '簽', '药': '藥', '获': '獲', '虫': '蟲', '证': '證', '适': '適',
    '采': '採', '价': '價', '余': '餘', '党': '黨', '划': '劃', '别': '別',
    '厂': '廠', '万': '萬', '丰': '豐', '个': '個', '于': '於', '凶': '兇',
    '占': '佔', '据': '據', '摆': '擺', '斗': '鬥', '种': '種', '苏': '蘇',
    '范': '範', '荡': '蕩', '荐': '薦', '荫': '蔭', '际': '際', '弃': '棄',
    '为': '為', '与': '與', '针': '針', '后': '後', '确': '確', '录': '錄', '诊': '診',
    '里': None, '着': '著', '台': None,
}

# 詞組：處理歧義字的正確選字，以及本專案常用詞。
PHRASES = [
    ('复制', '複製'), ('链接', '連結'), ('重复', '重複'), ('复杂', '複雜'),
    ('恢复', '恢復'), ('反复', '反覆'), ('里面', '裡面'), ('这里', '這裡'), ('哪里', '哪裡'), ('平台', '平臺'),
    ('那里', '那裡'), ('外面', '外面'), ('关系', '關係'), ('联系', '聯繫'),
    ('标注', '標註'), ('注明', '註明'), ('注释', '註釋'), ('备注', '備註'),
    ('制作', '製作'), ('制品', '製品'), ('制度', '制度'), ('控制', '控制'),
    ('限制', '限制'), ('机制', '機制'), ('压制', '壓制'), ('头发', '頭髮'),
    ('理发', '理髮'), ('周期', '週期'), ('周边', '周邊'), ('周围', '周圍'),
    ('昆仑', '崑崙'), ('干净', '乾淨'), ('干活', '幹活'), ('干扰', '干擾'),
    ('干针', '乾針'), ('骨干', '骨幹'), ('若干', '若干'), ('干涉', '干涉'),
    ('内脏', '內臟'), ('脏器', '臟器'), ('占卜', '占卜'), ('占据', '佔據'),
    ('占用', '佔用'), ('坐标', '坐標'), ('系统', '系統'),
    ('关系式', '關係式'), ('主体', '主體'), ('体系', '體系'), ('单体', '單體'),
    ('结合', '結合'), ('合并', '合併'), ('并列', '並列'), ('追踪', '追蹤'),
]

OUT = 'site/src/ui/han-convert-data.ts'


def pairs_of(chars, multi, ambig_target):
    """一對一直接取；歧義字取人工決策（可覆蓋 OpenCC 的預設），未決策者沿用第一個候選。
    None 表示保留原字不轉。"""
    out = {}
    for k, v in chars.items():
        if len(v) == 1:
            out[k] = v[0]
    for k in multi:
        out[k] = chars[k][0]
    # 人工決策最後套用，能覆蓋 OpenCC 的一對一預設（如「为」預設爲、「里」預設裏）。
    for k, t in ambig_target.items():
        if t:
            out[k] = t
        else:
            out.pop(k, None)
    return [(k, v) for k, v in out.items() if k != v]


def main():
    s2t_chars, _ = read_dict('STCharacters')
    t2s_chars, _ = read_dict('TSCharacters')
    s2t_multi = {k for k, v in s2t_chars.items() if len(v) > 1}
    t2s_multi = {k for k, v in t2s_chars.items() if len(v) > 1}

    s2t = pairs_of(s2t_chars, s2t_multi, AMBIG)
    # 繁→簡的歧義字（臺/臺/檯→台 等）取第一個候選，用於搜索折字。
    t2s_ambig = {k: v[0] for k, v in t2s_chars.items() if len(v) > 1}
    t2s = pairs_of(t2s_chars, t2s_multi, t2s_ambig)
    # 搜索折字要能吃掉顯示用的繁體（裏→里、衝→冲、崑→昆、標→标 等），
    # 直接由 S2T 反向補齊，保證 toHant 之後仍能折回。
    rev = {t: s for s, t in s2t}
    t2s_dict = dict(t2s)
    for t, s in rev.items():
        t2s_dict.setdefault(t, s)

    # 每行「簡繁」，以換行分隔：不靠字元奇偶配對，避免代理對字元（如罕用字）造成位移。
    s2t_s = '\n'.join(k + v for k, v in sorted(s2t))
    t2s_s = '\n'.join(k + v for k, v in sorted(t2s_dict.items()))
    ph = '\n'.join(f"  ['{a}', '{b}']," for a, b in PHRASES)

    with open(OUT, 'w', encoding='utf8') as f:
        f.write('// 自動生成，請勿手改：python3 scripts/gen_han_convert.py\n')
        f.write('// 來源：OpenCC STCharacters / TSCharacters（開放字表），歧義字取本專案語境的人工決策。\n')
        f.write(f'// 簡→繁 {len(s2t)} 字；繁→簡 {len(t2s_dict)} 字。\n')
        f.write("export const S2T_PAIRS =\n  '" + s2t_s.replace('\n', '\\n') + "';\n\n")
        f.write("export const T2S_PAIRS =\n  '" + t2s_s.replace('\n', '\\n') + "';\n\n")
        f.write('export const S2T_PHRASES: [string, string][] = [\n' + ph + '\n];\n')
    print(f'寫出 {OUT}：S2T {len(s2t)} 字、T2S {len(t2s_dict)} 字、詞組 {len(PHRASES)} 條')


if __name__ == '__main__':
    main()
