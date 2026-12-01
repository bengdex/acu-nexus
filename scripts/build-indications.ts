// 建置主治資料：把 AcuAtlas（CC BY 4.0）英文主治離線翻譯為簡體受控術語，產生 data/indications.json
// 不做生成式翻譯：整句走 PHRASE，其餘最長匹配詞塊 DICT；任何未覆蓋詞彙都會報出，補到覆蓋 100%。
import { readFileSync, writeFileSync } from 'node:fs';

const atlas = JSON.parse(readFileSync('/tmp/acu_atlas.json', 'utf8')).points;

// 整句／術語片語（正規化 key，優先匹配）
const PHRASE: Record<string, string> = {
  headache: '头痛', migraine: '偏头痛', 'one-sided headache': '偏头痛', 'temporal headache': '颞侧头痛',
  'frontal headache': '前额头痛', 'occipital headache': '后头痛', 'vertex headache': '巅顶头痛',
  'migraine or temporal headache': '偏头痛', 'fever with headache': '发热头痛',
  toothache: '牙痛', 'acute toothache': '急性牙痛', 'upper toothache': '上牙痛', 'lower toothache': '下牙痛',
  'sore throat': '咽喉肿痛', 'severe sore throat': '咽喉重痛', 'sudden sore throat': '突发咽喉痛',
  'dry or sore throat': '咽干或咽喉痛', 'throat pain or swelling': '咽喉肿痛',
  'sore or swollen throat': '咽喉肿痛', 'hoarse voice': '声音嘶哑', hoarseness: '声音嘶哑',
  'sudden hoarseness': '突发声音嘶哑', 'sudden voice change': '突发声音改变',
  'sudden loss of voice': '暴喑', 'sore throat or sudden loss of voice': '咽喉痛或暴喑',
  constipation: '便秘', diarrhea: '腹泻', diarrhoea: '腹泻', 'diarrhea or constipation': '腹泻或便秘',
  dysentery: '痢疾', 'loose stool': '便溏', 'loose stools': '便溏', 'blood in the stool': '便血',
  insomnia: '失眠', palpitations: '心悸', tinnitus: '耳鸣', 'ringing in the ears': '耳鸣',
  'tinnitus or reduced hearing': '耳鸣或听力减退', dizziness: '眩晕', vertigo: '眩晕',
  'dizziness or vertigo': '眩晕', edema: '水肿', oedema: '水肿', asthma: '哮喘', cough: '咳嗽',
  wheeze: '喘息', wheezing: '喘息', 'cough or wheezing': '咳嗽或喘息', 'cough with phlegm': '咳嗽有痰',
  'chronic weak cough': '久咳虚喘', 'copious phlegm': '痰多', 'coughing blood': '咳血',
  'coughing or vomiting blood': '咳血或吐血', 'shortness of breath': '气短',
  fainting: '晕厥', 'loss of consciousness': '神志不清', 'sudden loss of consciousness': '突然神志不清',
  fever: '发热', 'high fever': '高热', 'febrile illness': '热病', 'fever with agitation': '发热烦躁',
  'absence of sweating during fever': '发热无汗', jaundice: '黄疸', 'jaundice patterns': '黄疸证',
  goitre: '瘿瘤', goiter: '瘿瘤', 'goiter or neck swelling': '瘿瘤或颈部肿胀',
  'mumps': '痄腮', hernia: '疝气', 'hernia-type pain': '疝气痛', 'hernia-type groin pain': '腹股沟疝气痛',
  hemorrhoids: '痔疮', enuresis: '遗尿', sciatica: '坐骨神经痛', rhinitis: '鼻炎',
  'nasal obstruction': '鼻塞', 'nasal blockage': '鼻塞', 'nasal congestion': '鼻塞',
  'blocked nose': '鼻塞', 'blocked or runny nose': '鼻塞或流涕', 'nasal discharge': '鼻流清涕',
  nosebleed: '鼻衄', 'reduced sense of smell': '嗅觉减退', 'sinus pressure': '鼻窦胀感',
  'mouth ulcers': '口疮', 'mouth or tongue ulcers': '口舌生疮', 'foul breath': '口臭',
  'bitter taste': '口苦', 'acid regurgitation': '反酸', drooling: '流涎',
  'night sweating': '盗汗', 'poor appetite': '食欲不振', 'reduced appetite': '食欲不振',
  indigestion: '消化不良', 'intestinal rumbling': '肠鸣', 'intestinal disorder': '肠道病',
  'poor memory': '健忘', 'sighing': '善太息', tremor: '震颤', heatstroke: '中暑',
  'seizure patterns': '癫痫证', 'manic agitation': '狂躁', 'manic agitation in traditional presentations': '狂躁',
  irritability: '烦躁', anxiety: '焦虑', agitation: '躁动', restlessness: '心烦',
  'anxiety or agitation': '焦虑烦躁', 'severe agitation': '严重躁动',
  'generalized aching': '全身疼痛', 'generalized itching': '全身瘙痒',
  'no therapeutic needling indication': '无主治参考', 'location reference only': '仅定位参考',
  'breech presentation belongs specifically to supervised bl-67 moxibustion evidence':
    '胎位不正（仅 BL67 艾灸有专业指导证据）',
  'night blindness in traditional references': '夜盲', 'impaired night vision': '夜盲',
  'middle-ear inflammation': '中耳炎', 'scrofulous nodules': '瘰疬',
  'scrofulous nodules in traditional use': '瘰疬',
  'uterine prolapse': '子宫脱垂', 'spermatorrhea': '遗精', impotence: '阳痿',
  'urinary difficulty': '小便不利', 'urinary retention': '尿潴留', 'urinary frequency': '尿频',
  'difficult urination': '小便不利', 'painful urination': '尿痛',
  'difficulty swallowing': '吞咽困难', 'difficulty walking': '行走困难',
  'difficulty opening the mouth': '口噤不开', 'limited mouth opening': '张口受限',
  'restricted mouth opening': '张口受限',
  'poor appetite in deficiency patterns': '虚证食欲不振',
};

// 詞塊字典（最長匹配，lowercase；排序後逐詞掃描）
const DICT: [string, string][] = [
  // 症狀核心
  ['pain', '痛'], ['aching', '痛'], ['painful', '痛'], ['swelling', '肿'], ['swollen', '肿'],
  ['inflammation', '炎症'], ['distension', '胀'], ['distention', '胀'], ['distension', '胀'],
  ['fullness', '满'], ['discomfort', '不适'], ['oppression', '闷'], ['tightness', '紧'],
  ['congestion', '壅滞'], ['itching', '痒'], ['itchy', '痒'], ['itch', '痒'], ['numbness', '麻木'],
  ['tingling', '麻木刺痛'], ['weakness', '无力'], ['stiffness', '僵硬'], ['rigidity', '强直'],
  ['spasm', '痉挛'], ['cramp', '抽筋'], ['twitching', '瞤动'], ['clicking', '弹响'],
  ['redness', '红'], ['red', '红'], ['watering', '流泪'], ['tearing', '流泪'], ['discharge', '分泌物'],
  ['bleeding', '出血'], ['mass', '肿块'], ['masses', '肿块'], ['nodules', '结节'], ['eruptions', '疹'],
  ['ulcers', '溃疡'], ['swell', '肿'], ['heaviness', '沉重'], ['heavy sensation', '沉重感'],
  ['painful swelling', '肿痛'], ['restricted movement', '活动受限'], ['reduced movement', '活动减少'],
  // 部位
  ['abdominal pain', '腹痛'], ['abdominal distension', '腹胀'], ['abdominal distention', '腹胀'],
  ['abdominal fullness', '腹满'], ['abdominal bloating', '腹胀'], ['abdominal swelling', '腹部肿胀'],
  ['abdominal discomfort', '腹部不适'], ['abdominal', '腹'], ['abdomen', '腹'],
  ['lower abdominal pain', '下腹痛'], ['lower abdominal', '下腹'], ['lower abdomen', '下腹'],
  ['upper abdominal pain', '上腹痛'], ['upper abdominal', '上腹'],
  ['epigastric pain', '胃脘痛'], ['epigastric discomfort', '胃脘不适'], ['epigastric', '胃脘'],
  ['gastric pain', '胃痛'], ['stomach', '胃'],
  ['hypochondriac pain', '胁痛'], ['hypochondriac discomfort', '胁肋不适'],
  ['hypochondriac distension', '胁胀'], ['hypochondriac fullness', '胁满'], ['hypochondriac', '胁肋'],
  ['rib-side pain', '胁痛'], ['rib-side discomfort', '胁肋不适'], ['rib-side fullness', '胁满'],
  ['rib-side', '胁肋'], ['flank', '胁'], ['chest pain', '胸痛'], ['chest tightness', '胸部紧'],
  ['chest fullness', '胸满'], ['chest oppression', '胸闷'], ['chest congestion', '胸壅'],
  ['chest discomfort', '胸部不适'], ['chest distention', '胸胀'], ['chest', '胸'],
  ['precordial', '心前区'], ['cardiac-region', '心区'], ['cardiac', '心'], ['thoracic', '胸'],
  ['sternum', '胸骨'], ['breast pain', '乳房痛'], ['breast swelling', '乳房肿胀'],
  ['breast discomfort', '乳房不适'], ['breast', '乳房'], ['lactation', '泌乳'], ['milk flow', '乳汁'],
  ['low-back pain', '腰痛'], ['low-back weakness', '腰无力'], ['low-back', '腰'], ['lumbar weakness', '腰无力'],
  ['lumbar pain', '腰痛'], ['lumbar', '腰'], ['sacral stiffness', '骶部僵硬'], ['sacral pain', '骶痛'],
  ['sacral', '骶'], ['coccyx', '尾骨'], ['upper-back pain', '上背痛'], ['upper-back stiffness', '上背僵硬'],
  ['upper-back', '上背'], ['back pain', '背痛'], ['back stiffness', '背僵硬'], ['back', '背'],
  ['spinal stiffness', '脊柱僵硬'], ['shoulder-blade pain', '肩胛痛'], ['scapular pain', '肩胛痛'],
  ['scapular aching', '肩胛酸痛'], ['scapular', '肩胛'], ['shoulder stiffness', '肩僵硬'],
  ['shoulder pain', '肩痛'], ['shoulder swelling', '肩肿'], ['shoulder', '肩'],
  ['top-of-shoulder', '肩峰'], ['upper-arm pain', '上臂痛'], ['upper-arm weakness', '上臂无力'],
  ['upper arm', '上臂'], ['upper-arm', '上臂'], ['arm weakness', '臂无力'], ['arm', '臂'],
  ['elbow pain', '肘痛'], ['elbow', '肘'], ['forearm pain', '前臂痛'], ['forearm', '前臂'],
  ['wrist pain', '腕痛'], ['wrist', '腕'], ['hand weakness', '手无力'], ['hand', '手'],
  ['finger stiffness', '指僵硬'], ['finger', '指'], ['thumb', '拇指'], ['little finger', '小指'],
  ['index finger', '食指'], ['hip pain', '髋痛'], ['hip', '髋'], ['buttock pain', '臀痛'],
  ['buttock', '臀'], ['thigh pain', '大腿痛'], ['thigh tightness', '大腿紧绷'], ['thigh', '大腿'],
  ['knee pain', '膝痛'], ['knee swelling', '膝肿'], ['knee', '膝'], ['popliteal', '腘'],
  ['leg weakness', '小腿无力'], ['leg pain', '小腿痛'], ['leg', '小腿'], ['lower-leg', '小腿'],
  ['calf weakness', '小腿无力'], ['calf pain', '小腿痛'], ['calf spasm', '小腿痉挛'], ['calf cramp', '小腿抽筋'],
  ['calf', '腓肠'], ['ankle pain', '踝痛'], ['ankle swelling', '踝肿'], ['ankle', '踝'],
  ['heel pain', '足跟痛'], ['heel', '足跟'], ['foot pain', '足痛'], ['dorsum of the foot', '足背'],
  ['dorsum', '背侧'], ['toe', '趾'], ['great toe', '大趾'], ['little toe', '小趾'],
  ['nausea', '恶心'], ['vomiting', '呕吐'], ['chills', '恶寒'], ['diarrhea', '腹泻'], ['diarrhoea', '腹泻'],
  ['blurred vision', '视物模糊'], ['visual disturbance', '视物不清'], ['visual dimness', '视物昏暗'],
  ['movement', '活动'], ['irregular', '不调'], ['frontal', '前额'], ['vertex', '巅顶'],
  ['urinary', '泌尿'], ['retention', '潴留'], ['ringing', '鸣'], ['sore', '痛'], ['patterns', '证'],
  ['throat pain', '咽喉痛'], ['pelvic discomfort', '盆腔不适'], ['pelvic', '盆腔'],
  ['poor concentration', '注意力不集中'], ['radiating into the arm', '放射至臂'],
  ['rectal prolapse', '直肠脱垂'], ['restricted abduction', '外展受限'],
  ['restricted arm movement', '臂活动受限'], ['restricted shoulder movement', '肩活动受限'],
  ['lifting the arm', '举臂'], ['upper-limb movement', '上肢活动'], ['upper-limb impairment', '上肢损伤'],
  ['weak upper eyelids', '上睑无力'], ['difficult breathing', '呼吸困难'],
  ['yellowing of the eyes', '目黄'], ['wheezing with deficiency', '虚喘'],
  ['behind the ear', '耳后'], ['thumb-side hand weakness', '拇指侧手无力'],
  ['sudden voice loss', '暴喑'], ['sudden', '突发'], ['upper back pain', '上背痛'],
  ['limb heaviness', '肢体沉重'], ['the', ''], ['on', ''], ['with', ''], ['of', ''],
  ['upper limb', '上肢'], ['upper arm', '上臂'], ['lateral leg pain', '外侧小腿痛'],
  ['arm', '臂'], ['knee', '膝'], ['leg', '小腿'], ['foot', '足'], ['hand', '手'],
  // 長散文補充
  ['a heavy sensation in the head', '头重'], ['a sensation of fullness in the chest', '胸满'],
  ['agitation', '躁动'], ['along the posterior upper arm', '沿上臂后侧'],
  ['anxiety-related restlessness', '焦虑心烦'], ['around the coccyx', '尾骨周围'],
  ['around the lower abdomen', '下腹周围'], ['around the outer canthus', '外眼角周围'],
  ['around the umbilicus', '脐周'], ['at the great toe', '大趾处'], ['at the lip', '唇部'],
  ['behind the sternum', '胸骨后'], ['below the breast', '乳房下'], ['beneath the jaw', '下颌下'],
  ['between the scapula', '肩胛间'], ['blocked', '阻滞'], ['breathing', '呼吸'],
  ['cold symptoms', '感冒症状'], ['cold', '寒'], ['collapse patterns', '虚脱证'],
  ['constraint', '郁结'], ['cough', '咳嗽'], ['coughing', '咳嗽'],
  ['daytime sleepiness', '嗜睡'], ['difficult', '困难'], ['difficult labor patterns', '难产证'],
  ['difficult swallowing', '吞咽困难'], ['digestive weakness', '消化虚弱'], ['disorders', '病'],
  ['disturbed sleep', '睡眠不安'], ['dry', '干'], ['excessive tearing', '流泪过多'],
  ['exterior illness', '外感病'], ['eye', '目'], ['eyebrow pain', '眉棱骨痛'], ['face', '面'],
  ['fainting patterns', '晕厥证'], ['feverish disorders', '热病'], ['feverish exterior patterns', '发热表证'],
  ['frequency', '频数'], ['heat in the soles', '足底热'], ['hiccup', '呃逆'],
  ['inability to raise the arm', '臂不能上举'], ['infertility patterns', '不孕证'],
  ['inflamed skin', '皮肤炎症'], ['in the chest', '胸中'], ['in the shoulder', '肩部'],
  ['into the little finger', '入小指'], ['legs', '小腿'], ['little-finger pain', '小指痛'],
  ['little-toe pain', '小趾痛'], ['lower leg', '小腿'], ['lower limb', '下肢'],
  ['low milk flow', '乳汁少'], ['mouth', '口'], ['muscle spasm', '肌肉痉挛'],
  ['nasal bleeding', '鼻衄'], ['near the outer eye', '外眼附近'], ['opening the eyes', '睁眼'],
  ['poor digestion of fats', '脂肪消化差'], ['poor digestion', '消化弱'],
  ['recurrent exterior illness', '反复外感'], ['reflux', '反流'], ['region', ''],
  ['thoracolumbar stiffness', '胸腰僵硬'], ['throat', '咽喉'], ['urgency', '急迫'],
  // 介係詞／功能詞
  ['in', ''], ['at', ''], ['near', '附近'], ['around', '周围'], ['below', '下'],
  ['beneath', '下'], ['behind', '后'], ['between', '间'], ['along', '沿'], ['into', '入'],
  ['opening', '开'],
  ['blood', '血'], ['breathlessness', '气喘'], ['night blindness', '夜盲'],
  ['persistent cough', '久咳'], ['runny nose', '鼻流清涕'], ['spine', '脊柱'],
  ['strain', '劳损'], ['tension', '紧张'],
  ['neck stiffness', '颈项僵硬'], ['neck pain', '颈项痛'], ['neck swelling', '颈部肿胀'], ['neck', '颈项'],
  ['stiff neck', '颈项僵硬'], ['jaw pain', '下颌痛'], ['jaw swelling', '下颌肿'], ['jaw', '下颌'],
  ['temporomandibular pain', '颞下颌痛'], ['temporomandibular discomfort', '颞下颌不适'],
  ['temporomandibular', '颞下颌'], ['cheek swelling', '面颊肿'], ['cheek', '面颊'],
  ['facial pain', '面痛'], ['facial swelling', '面肿'], ['facial weakness', '面肌无力'], ['facial', '面'],
  ['deviation of the mouth', '口眼歪斜'], ['mouth corner', '口角'], ['mouth sores', '口疮'],
  ['mouth pain', '口痛'], ['lips', '唇'], ['gums', '牙龈'], ['tongue stiffness', '舌僵硬'],
  ['tongue', '舌'], ['eye redness', '目赤'], ['eye pain', '目痛'], ['eye discomfort', '目不适'],
  ['eye disorders', '目病'], ['eye symptoms', '眼部症状'], ['eye or ear symptoms', '眼耳症状'],
  ['eyes', '目'], ['eyelid twitching', '眼睑瞤动'], ['drooping eyelid', '眼睑下垂'],
  ['eyelid', '眼睑'], ['outer canthus', '外眼角'], ['outer eye', '外眼'],
  ['ear pain', '耳痛'], ['ear symptoms', '耳部症状'], ['earache', '耳痛'],
  ['reduced hearing', '听力减退'], ['hearing difficulty', '听力障碍'], ['ear', '耳'],
  ['head', '头'], ['genital itching', '前阴痒'], ['genital pain', '前阴痛'],
  ['genital discomfort', '前阴不适'], ['genital swelling', '前阴肿'], ['genital', '前阴'],
  ['perineal', '会阴'], ['groin pain', '腹股沟痛'], ['groin discomfort', '腹股沟不适'], ['groin', '腹股沟'],
  ['umbilicus', '脐'], ['axillary swelling', '腋肿'], ['axillary', '腋'],
  ['menstrual pain', '痛经'], ['painful periods', '痛经'], ['menstrual irregularity', '月经不调'],
  ['irregular menstruation', '月经不调'], ['menstruation', '月经'], ['menstrual', '月经'],
  ['vaginal discharge', '带下'], ['chronic vaginal discharge', '久带'],
  ['uterine bleeding', '子宫出血'], ['heavy menstrual bleeding', '月经过多'],
  ['heavy uterine bleeding', '子宫大量出血'], ['irregular bleeding', '出血不规则'],
  ['excessive uterine bleeding', '子宫出血过多'], ['absent menstruation', '经闭'],
  ['skin', '皮肤'], ['febrile', '发热'], ['deficiency patterns', '虚证'], ['cold-type', '寒型'],
  ['heat-related', '热型'], ['emotional constraint', '情志郁结'], ['food accumulation', '食积'],
  ['blood-deficiency', '血虚'], ['stasis', '瘀'], ['prolapse patterns', '脱垂证'],
  ['collapsed patterns', '虚脱证'], ['urinary disorders', '泌尿病'], ['reproductive deficiency patterns', '生殖虚证'],
  ['reproductive discharge', '生殖分泌物'], ['reproductive disorders', '生殖病'],
  ['bowel dysfunction', '肠功能失常'], ['urinary or reproductive disorders', '泌尿或生殖病'],
  ['infantile', '小儿'], ['fatigue', '乏力'], ['cold limbs', '四肢厥冷'],
  ['limb heaviness', '肢体沉重'], ['limbs', '肢体'], ['tendon tightness', '筋脉拘急'],
  ['grip strength', '握力'], ['paralysis', '瘫痪'], ['post-stroke', '中风后'],
  ['speech difficulty', '言语不利'], ['voice loss', '失音'], ['smell', '嗅觉'],
  ['soles', '足底'], ['outer', '外侧'], ['lateral', '外侧'], ['medial', '内侧'],
  ['posterior', '后侧'], ['anterior', '前侧'], ['localized', '局部'],
  ['abduction', '外展'], ['flexing', '屈曲'], ['extending', '伸展'], ['elevation', '上举'],
  ['flexion', '屈曲'], ['acute', '急性'], ['chronic', '慢性'], ['early-stage', '初期'],
  ['reduced', '减退'], ['limited', '受限'], ['difficulty', '困难'], ['generalized', '全身性'],
];
DICT.sort((a, b) => b[0].length - a[0].length);

const norm = (s: string) => s.toLowerCase().trim().replace(/\.$/, '').replace(/\s+/g, ' ');

// 把 "symptom of/on the region" 改寫成 "region symptom"
function reorder(s: string): string {
  let prev;
  do {
    prev = s;
    s = s.replace(/^(.+?) (pain|swelling|numbness|weakness|stiffness|discomfort|fullness|tightness) (?:of|on) (?:the )?(.+)$/,
      (_m, head, sym, region) => `${region} ${head} ${sym}`.replace(/\s+/g, ' ').trim());
  } while (s !== prev);
  return s;
}

function scan(s: string): string | { miss: string } {
  if (PHRASE[s]) return PHRASE[s];
  let out = '', i = 0;
  while (i < s.length) {
    if (s[i] === ' ') { i++; continue; }
    const hit = DICT.find(([en]) => s.startsWith(en, i) && (i + en.length === s.length || s[i + en.length] === ' '));
    if (!hit) return { miss: s.slice(i) };
    out += hit[1]; i += hit[0].length;
  }
  return out;
}

function translateClause(raw: string): string {
  let s = reorder(norm(raw));
  const r = scan(s);
  if (typeof r !== 'string') throw new Error(`未覆蓋：${raw}  →  詞塊「${r.miss}」`);
  return r;
}

function translate(raw: string): string {
  let s = norm(raw);
  let prefix = '';
  if (s.startsWith('reference uses include ')) { prefix = '参考主治：'; s = s.slice(23); }
  // 頂層切分：or 為選擇，逗號/and 為列舉
  const orParts = s.split(' or ');
  const zh = orParts.map((op) =>
    op.split(/,| and /).map((c) => c.trim()).filter(Boolean).map((c) => translateClause(c)).join('、')).join('或');
  return prefix + zh;
}

// ---- 組裝輸出
const outPoints: Record<string, { en: string[]; zh: string[] }> = {};
let failures = 0;
for (const p of atlas) {
  const code = p.id.replace('-', '').replace(/^LV/, 'LR');
  const en = (p.indications || '').split(';').map((x) => x.trim()).filter(Boolean);
  const zh: string[] = [];
  for (const item of en) {
    try { zh.push(translate(item)); } catch (e) { console.error((e as Error).message); failures++; }
  }
  outPoints[code] = { en, zh };
}

if (failures) {
  console.error(`\n${failures} 項未覆蓋，補字典後重跑。`);
  process.exit(1);
}
writeFileSync('data/indications.json', JSON.stringify({
  license: {
    name: 'CC BY 4.0', source: 'AcuAtlas 361-Point Acupuncture Atlas Dataset',
    url: 'https://acupointatlas.com/atlas/', adapted: true,
  },
  points: outPoints,
}, null, 1));
console.log(`indications.json 產出完成，共 ${Object.keys(outPoints).length} 穴。`);
