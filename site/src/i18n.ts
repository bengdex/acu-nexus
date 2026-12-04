// Interface strings of the explorer. The static page text lives in index.html in both languages
// (elements marked data-l="en" / data-l="zh"; CSS shows one set).
// 第三語言 zh-Hant（繁）由 zh 簡體表經反向字表自動轉換，不另維護一份翻譯。
import { toHant } from './ui/zh';

export type Lang = 'en' | 'zh' | 'zh-Hant';

const S = {
  en: {
    tagline: 'Expert-consensus locations of the 361 WHO standard acupoints',
    search: 'Search points',
    searchPlaceholder: 'LU7, Lieque, 列缺',
    noResults: 'No matching point',
    meridians: 'Meridians',
    showAll: 'Show all',
    layers: 'Anatomy',
    skinOpacity: 'Skin opacity',
    overlays: 'Overlays',
    points: 'Points',
    lines: 'Meridian lines',
    rulers: 'B-cun rulers',
    layer_skin: 'Skin', layer_muscle: 'Muscles', layer_bone: 'Bones', layer_ligament: 'Ligaments & cartilage',
    layer_organ: 'Organs', layer_vessel: 'Vessels', layer_nerve: 'Nerves',
    loading: 'Loading', loadingBody: 'Loading the body', failed: 'Could not load',
    front: 'Front', back: 'Back', left: 'Left', right: 'Right', reset: 'Reset view',
    leftTitle: "View the body's left side", rightTitle: "View the body's right side",
    hint: 'Drag to rotate · scroll or pinch to zoom · right-drag to pan',
    hintTouch: 'Drag to rotate · pinch to zoom · two fingers to pan',
    side_L: 'Left', side_R: 'Right', side_M: 'Midline',
    meridian: 'Meridian', side: 'Side', position: 'Position', nearestBone: 'Nearest bone', boneDistance: 'Distance to bone', locTitle: 'Location',
    copy: 'Copy', copied: 'Copied', copyLink: 'Copy link', close: 'Close', mirror: 'Other side',
    prev: 'Previous point', next: 'Next point',
    lifted: 'Drawn on the garment surface; the coordinate is on the skin beneath it.',
    boneNote: 'Straight-line distance in this model, not a needling depth.',
    controls: 'Layers & meridians', about: 'About', theme: 'Switch colour theme', github: 'GitHub repository',
    explorer: '3D explorer', webglFail: 'Your browser could not start WebGL, so the 3D explorer is shown as a still image.',
    pointsCount: (n: number) => `${n} points`,
    cun: 'cun',
    rulerFrom: 'B-cun',
    regionAll: 'All regions',
    autoZoom: 'Zoom to region on select',
    indications: 'Indications',
    etc: 'etc.',
    noData: 'No data available yet',
    nearbyTitle: 'Nearby points',
    nearbyOff: 'Off',
    nearbyEmpty: 'No nearby points at this radius',
    nearbyCount: (n: number) => `${n} point${n === 1 ? '' : 's'}`,
    groups: 'Point groups',
    group_shu: 'Five Shu',
    group_yuan: 'Yuan-source',
    group_luo: 'Luo-connecting',
    group_xi: 'Xi-cleft',
    group_backShu: 'Back-Shu',
    group_frontMu: 'Front-Mu',
    group_hui: 'Eight influential',
    group_lowerSea: 'Lower He-sea',
    group_eightVessel: 'Eight vessel confluent',
    group_firsts: 'First points',
    group_lasts: 'Last points',
    group_endpoints: 'First & last points',
    role_well: 'Jing-well', role_spring: 'Ying-spring', role_stream: 'Shu-stream', role_river: 'Jing-river', role_sea: 'He-sea',
    role_first: 'First', role_last: 'Last',
    rxTitle: 'Prescriptions',
    rxAll: 'All',
    rxNotInModel: 'Not in model',
    rxcat_classic: 'Meridian points',
    rxcat_classicThrough: 'Through-needling',
    rxcat_classicOther: 'Other schools',
    rxcat_classicOtherThrough: 'Schools + through',
    customTitle: 'Custom combinations',
    customName: 'Name',
    customAddRx: 'Add prescription',
    customAddPoint: 'Add point',
    customAddCurrent: 'Add selected point',
    customSave: 'Save combination',
    customEmptyDraft: 'No points yet',
    customDelete: 'Delete combination',
    navTitle: 'Region guide',
    navFront: 'Front',
    navBack: 'Back',
    navHint: 'Tap a block to jump to that region, then pick a point to fly closer.',
    navAlign: 'Square up',
    annoTitle: 'Annotations',
    annoAdd: 'Add annotation',
    annoStart: 'Start',
    annoStop: 'Stop',
    annoCun: 'cun',
    annoPurge: 'Delete by name prefix',
    annoExport: 'Export JSON',
    annoImport: 'Import JSON',
    annoExportOk: 'Exported {n} entries',
    annoImportOk: 'Overwritten with {n} entries; the previous copy is kept as a backup',
    annoImportBad: 'Import failed: this is not valid annotation JSON',
    annoImportAsk: 'This file is valid \u2014 append it, or overwrite everything?',
    annoImportAppend: 'Append',
    annoImportOverwrite: 'Overwrite',
    annoImportCancel: 'Cancel',
    annoImportAppendOk: 'Appended {n} entries; {m} in total now',
    annoNeedPoint: 'Start or end not found. Create that point first, then save the through-needle.',
    annoMode: 'Annotate on surface',
    annoHint: 'Turn on, then click the body surface to place a marker. Model coordinates only, not a clinical site.',
    annoModePoint: 'Single point',
    annoModeThrough: 'Through needle',
    annoHintPoint: 'Click the body surface to add a point; click a row to rename, set side, and add B as reference to read the A-B gap in cun.',
    annoHintThrough: 'Pick a start and an end among known points or your annotated points, then save.',
    annoModeRef: 'Reference point',
    annoHintRef: 'Click the body surface to place a reference point; usable as a distance reference and as a through-needle end, not a formal acupoint.',
    annoEmpty: 'No annotations yet',
    annoName: 'Name',
    annoSide: 'Side',
    annoRef: 'Reference point',
    annoRefPick: 'Search point name or code',
    annoAddRef: 'Add reference',
    annoNote: 'Note',
    annoSource: 'Source',
    annoDelete: 'Delete',
    annoDistance: 'Distance',
    annoDistNote: 'Model straight-line distance; the cun value is converted at 21.5 mm/cun, not a bone-proportional cun.',
    annoFrom: 'Start',
    annoTo: 'End',
    annoSaveThrough: 'Save through-needle',
    annoUnnamed: 'Untitled',
    annoBilateral: 'Bilateral (auto mirror)',
    annoModeLineage: 'Lineage point',
    annoHintLineage: 'Turn on, then click the body surface to add a point of your own lineage; set the lineage and a short code. Local to this browser only.',
    annoLineage: 'Lineage',
    annoLineageNone: 'No lineage',
    annoCode: 'Code',
    annoLineagePoint: 'Lineage point',
    rxFrom: 'Start',
    rxTo: 'End',
    rxFromPoint: 'Start point',
    rxToPoint: 'End point',
    skip: 'Skip to the dataset description',
    layerBusy: (p: number) => `${p}%`,
  },
  zh: {
    tagline: '361 个 WHO 标准经穴的专家共识定位',
    search: '搜索穴位',
    searchPlaceholder: 'LU7、Lieque、列缺',
    noResults: '没有匹配的穴位',
    meridians: '经脉',
    showAll: '全部显示',
    layers: '解剖层',
    skinOpacity: '皮肤不透明度',
    overlays: '叠加',
    points: '穴位点',
    lines: '经线',
    rulers: '骨度分寸尺',
    layer_skin: '皮肤', layer_muscle: '肌肉', layer_bone: '骨骼', layer_ligament: '韧带与软骨',
    layer_organ: '内脏', layer_vessel: '血管', layer_nerve: '神经',
    loading: '加载中', loadingBody: '正在加载人体', failed: '加载失败',
    front: '前', back: '后', left: '左', right: '右', reset: '复位视角',
    leftTitle: '查看身体左侧', rightTitle: '查看身体右侧',
    hint: '拖动旋转 · 滚轮或双指缩放 · 右键拖动平移',
    hintTouch: '单指旋转 · 双指缩放 · 双指拖动平移',
    side_L: '左', side_R: '右', side_M: '中线',
    meridian: '经脉', side: '侧别', position: '坐标', nearestBone: '最近骨', boneDistance: '到骨距离', locTitle: '定位',
    copy: '复制', copied: '已复制', copyLink: '复制链接', close: '关闭', mirror: '对侧',
    prev: '上一穴', next: '下一穴',
    lifted: '此点画在衣物表面；坐标位于其下方的皮肤上。',
    boneNote: '模型中的直线几何距离，不是进针深度。',
    controls: '图层与经脉', about: '项目说明', theme: '切换明暗主题', github: 'GitHub 仓库',
    explorer: '三维浏览器', webglFail: '浏览器未能启动 WebGL，三维浏览器以静态图代替。',
    pointsCount: (n: number) => `${n} 个点`,
    cun: '寸',
    rulerFrom: '骨度',
    regionAll: '全部分区',
    autoZoom: '选取时放大该部位',
    indications: '主治',
    etc: '等等',
    noData: '暂无主治数据',
    nearbyTitle: '邻近穴位',
    nearbyOff: '关闭',
    nearbyEmpty: '此半径暂无邻近穴位',
    nearbyCount: (n: number) => `${n} 个`,
    groups: '特定穴',
    group_shu: '五输穴',
    group_yuan: '原穴',
    group_luo: '络穴',
    group_xi: '郄穴',
    group_backShu: '背俞穴',
    group_frontMu: '募穴',
    group_hui: '八会穴',
    group_lowerSea: '下合穴',
    group_eightVessel: '八脉交会穴',
    group_firsts: '首穴',
    group_lasts: '尾穴',
    group_endpoints: '首尾穴',
    role_well: '井', role_spring: '荥', role_stream: '输', role_river: '经', role_sea: '合',
    role_first: '首', role_last: '尾',
    rxTitle: '针方',
    rxAll: '全部',
    rxNotInModel: '模型未收录',
    rxcat_classic: '传统经穴',
    rxcat_classicThrough: '经穴＋透针',
    rxcat_classicOther: '经穴＋流派',
    rxcat_classicOtherThrough: '流派＋透针',
    customTitle: '自订组合',
    customName: '名称',
    customAddRx: '加入针方',
    customAddPoint: '加入穴位',
    customAddCurrent: '加入目前穴位',
    customSave: '储存组合',
    customEmptyDraft: '尚无穴位',
    customDelete: '删除组合',
    navTitle: '部位导航',
    navFront: '正面',
    navBack: '背面',
    navHint: '点方塊直接跳到該部位，再点一个穴名飛近。',
    navAlign: '對正',
    annoTitle: '标注',
    annoAdd: '新增标注',
    annoStart: '开始',
    annoStop: '停止',
    annoCun: '寸',
    annoPurge: '按名称前缀删除',
    annoExport: '导出 JSON',
    annoImport: '导入 JSON',
    annoExportOk: '已导出 {n} 条',
    annoImportOk: '已覆寫為 {n} 條，先前內容已備份',
    annoImportBad: '导入失败：文件不是有效的标注 JSON',
    annoImportAsk: '檔案有效：要附加到現有標註，還是整份覆寫？',
    annoImportAppend: '附加',
    annoImportOverwrite: '覆寫',
    annoImportCancel: '取消',
    annoImportAppendOk: '已附加 {n} 條，現有共 {m} 條',
    annoNeedPoint: '起点或终点没找到：请先新增该穴道，再保存透针。',
    annoMode: '表面标注',
    annoHint: '开启后点击人体表面放置标记；仅模型坐标，非临床定位。',
    annoModePoint: '单穴',
    annoModeThrough: '透针',
    annoHintPoint: '点击人体表面新增单穴；点列表项可改名、设侧别，并在参考点栏加入 B 穴读 A、B 间隔几寸。',
    annoHintThrough: '从已知穴位或已标注点中选起点与终点，保存后画出透针线。',
    annoModeRef: '参考点',
    annoHintRef: '点击人体表面放置参考点；可当参考点来源与透针端点，不列入正式穴位。',
    annoEmpty: '尚无标注',
    annoName: '名称',
    annoSide: '侧别',
    annoRef: '参考点',
    annoRefPick: '搜索穴位名或穴码',
    annoAddRef: '加入参考点',
    annoNote: '备注',
    annoSource: '来源',
    annoDelete: '删除',
    annoDistance: '距离',
    annoDistNote: '模型直线距离；「寸」按 21.5 mm/寸换算，非骨度分寸。',
    annoFrom: '起点',
    annoTo: '终点',
    annoSaveThrough: '保存透针',
    annoUnnamed: '未命名',
    annoBilateral: '双侧（自动补另一边）',
    annoModeLineage: '门派穴',
    annoHintLineage: '开启后点击人体表面新增门派自订穴；可指定门派与代号，仅存在本机浏览器。',
    annoLineage: '门派',
    annoLineageNone: '未指定门派',
    annoCode: '代号',
    annoLineagePoint: '门派穴',
    rxFrom: '起点',
    rxTo: '终点',
    rxFromPoint: '起点穴',
    rxToPoint: '终点穴',
    skip: '跳到数据集说明',
    layerBusy: (p: number) => `${p}%`,
  },
};
export type Strings = typeof S.en;

// 由簡體表反向轉繁；函數型字串（帶參數）原樣保留。
const zhHant = Object.fromEntries(
  Object.entries(S.zh).map(([k, v]) => [k, typeof v === 'function' ? v : toHant(String(v))]),
) as Strings;
const STR: Record<Lang, Strings> = { en: S.en, zh: S.zh, 'zh-Hant': zhHant };

let lang: Lang = 'en';
const listeners = new Set<(l: Lang) => void>();

export function initLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  let saved: string | null = null;
  try { saved = localStorage.getItem('acu361.lang'); } catch { /* storage unavailable */ }
  const pick = q === 'zh' || q === 'en' || q === 'zh-Hant' ? q
    : saved === 'zh' || saved === 'en' || saved === 'zh-Hant' ? saved : 'en';
  setLang(pick as Lang, false);
  injectHantStatic();
  return lang;
}

export function setLang(l: Lang, persist = true) {
  lang = l;
  document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l === 'zh-Hant' ? 'zh-Hant' : 'en';
  document.documentElement.dataset.lang = l;
  if (persist) { try { localStorage.setItem('acu361.lang', l); } catch { /* storage unavailable */ } }
  for (const f of listeners) f(l);
}
export const getLang = () => lang;
export const t = (): Strings => STR[lang];
export const onLang = (f: (l: Lang) => void) => { listeners.add(f); };

/** 遞迴把元素內文字節點轉繁，保留 <code>/<a> 等巢狀標籤與屬性。 */
function convertTree(node: HTMLElement) {
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      if (child.textContent) child.textContent = toHant(child.textContent);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      convertTree(child as HTMLElement);
    }
  });
}

/** 為 HTML 中每一對 [data-l="zh"] 補一個 [data-l="zh-Hant"] 節點，文本由簡體轉繁。 */
export function injectHantStatic() {
  document.querySelectorAll<HTMLElement>('[data-l="zh"]').forEach((el) => {
    const parent = el.parentElement; if (!parent) return;
    if (parent.querySelector('[data-l="zh-Hant"]')) return;
    const h = el.cloneNode(true) as HTMLElement;
    h.setAttribute('data-l', 'zh-Hant');
    convertTree(h);
    el.after(h);
  });
}
