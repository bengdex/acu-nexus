// Interface strings of the explorer. The static page text lives in index.html in both languages
// (elements marked data-l="en" / data-l="zh"; CSS shows one set).
// 第三語言 zh-Hant（繁）由 zh 簡體表經反向字表自動轉換，不另維護一份翻譯。
import { toHant, isSimpChar } from './ui/zh';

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
    rxExtraWhy: 'No 3D position in the model yet; build it as a lineage point so it can be shown and used in prescriptions.',
    rxcat_classic: 'Meridian points',
    rxcat_classicThrough: 'Through-needling',
    rxcat_classicOther: 'Other schools',
    rxcat_classicOtherThrough: 'Schools + through',
    rxTbTitle: 'Textbook prescriptions',
    rxTbHint: 'Taken verbatim from the textbook: main points, adjunct points and the modification notes. No needling method is recorded, so this is not a clinical guide.',
    rxTbMain: 'Main',
    rxTbAdjunct: 'Adjunct',
    rxTbModify: 'Modifications',
    rxTbPage: 'p.',
    rxTbCopy: 'Copy formula',
    rxTbCopied: 'Copied',
    rxTbLink: 'Copy link',
    rxTbLinkCopied: 'Link copied',
    rxRandom: 'Pick a formula',
    rxDongshi: 'Tung 2D atlas (points and groups)',
    rxSearch: 'Filter formulas',
    niAlt: 'Alternate point named in class, not part of this formula',
    rvTitle: 'Review',
    rvHint: 'Ten questions a day. A right answer moves the card up a box; a wrong one brings it back tomorrow. Boxes sit at 1, 3, 5, 7, 14 and 28 days. A card counts as learned after two right answers in a row, and keeps coming back on its box schedule. Adjunct questions cycle easy → medium → hard by day.',
    rvStart: 'Start review',
    rvNext: 'Next',
    rvQuit: 'End round',
    rvExport: 'Export cards',
    rvExportJson: 'Export JSON',
    rvQmer: 'belongs to which channel',
    rvQloc: 'is located where',
    rvQpart: 'sits in which region',
    rvQind: 'treats what',
    rvQmod: 'modifications',
    rvQadj: 'adjunct points are',
    rvQrx: 'points used',
    rvRight: 'Correct',
    rvWrong: 'Wrong, the answer is',
    rvDone: 'Round finished',
    rvEmpty: 'Nothing due today',
    rvProgress: 'Question {i} of {n}',
    rvAll: 'All types',
    rvRoundScore: 'This round: {r} of {n} right',
    rvWrongList: 'Missed this round',
    rvToday: 'Today {d} answered, {r} right',
    rvTypes: 'Accuracy by type',
    rvKp: 'point → channel',
    rvKpl: 'point → location',
    rvKx: 'extra point → region',
    rvKxl: 'extra point → location',
    rvKxa: 'extra point → treats',
    rvKr: 'formula → points',
    rvKra: 'formula → adjuncts',
    rvKrm: 'formula → changes',
    rvQlocEx: 'where is it roughly',
    rvTierLabel: 'Adjunct difficulty',
    rvTierAuto: 'auto',
    rvTierEasy: 'easy',
    rvTierMid: 'medium',
    rvTierHard: 'hard',
    rvTierFallback: 'distractors short, stepped down to {t}',
    annoLoc: 'location',
    rvTagMer: 'point',
    rvTagEx: 'extra point',
    rvTagRx: 'formula',
    rvWeak: 'Not yet learned',
    rvLastWrong: 'Missed last time',
    rvPractice: 'Practise these',
    rvMore: '{n} more',
    groupPt: '{n} points',
    blockTitle: 'Extra points by region',
    blockAll: 'All',
    blockHeadNeck: 'Head & neck',
    blockChestAbdomen: 'Chest & abdomen',
    blockBack: 'Back',
    blockUpperLimb: 'Upper limb',
    blockLowerLimb: 'Lower limb',
    tcmTitle: 'New TCM formulas',
    tcmHint: 'Formulas dictated by the site owner, recorded as given: points, needle direction, side rule. No depth, no retention time, no efficacy claim.',
    tcmMale: 'Male · left',
    tcmFemale: 'Female · right',
    tcmSide: 'Side rule',
    tcmThrough: 'Through needle',
    tcmArea: 'Entry area',
    tcmBoth: 'both',
    tcmBilateral: 'Both sides',
    tcmNeedle: 'Needling',

    niTitle: 'Ni Haixia formulas',
    niHint: 'Condensed from the public 《人紀·針灸》 lecture notes: the condition as it was raised in class, the points named, and the section/page. No needling method and no efficacy claim — for lineage revision only.',
    niRef: 'Source',
    niMain: 'Points',
    niNote: 'Class note: ',
    niNoPos: 'Model has no location for this point',
    niCopy: 'Copy formula',
    rxFavTitle: 'Saved formulas',
    rxFavAdd: 'Save this formula',
    rxFavDel: 'Remove from saved',
    rxTbModLight: 'Light up with modification points',
    rxTbNoPattern: 'Formula',
    rxIdxTitle: 'Appears in these prescriptions',
    rxIdxNone: 'None yet',
    rxIdxMore: (n: number) => `+${n} more`,
    rxTbAshi: 'Main point was Ashi (no fixed location), left out.',
    rxTbAdjTitle: 'Symptom adjuncts',
    rxTbTherapy: 'Other methods',
    rxTbRehab: 'Rehab in the text',
    rxTbPrevent: 'Prevention in the text',
    rxTbSafety: 'Safety',
    rxTbNoteLabel: 'Note',
    tocTitle: 'Textbook contents',
    tocChapters: 'Chapters',
    tocHint: 'Print pages of the textbook contents; body PDF page = print page + 25. A disease with formulas opens that group; a channel opens that meridian.',
    tocGo: 'open',
    tocNoList: 'Only the channel list is excerpted so far.',
    tocSearch: 'Filter chapters or diseases',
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
    annoLineageManage: 'Lineages',
    annoLineageEmpty: 'No lineages yet',
    annoLineageNewPh: 'New lineage name',
    annoLineageAdd: 'Add',
    annoLineageTagAdd: '＋ Lineage',
    annoLineageColor: 'Colour',
    annoLineageReadonly: 'Built-in · read-only',
    annoLineageROBadge: 'read-only',
    annoLineageDelete: 'Delete lineage',
    annoLineageNeedName: 'Enter a lineage name first',
    annoLineageDup: 'A lineage with this name already exists; a separate one is still created',
    annoLineageConfirm: 'Click × again to delete this lineage. Its points stay and become unassigned.',
    annoLineageDeleted: 'Lineage deleted; points now unassigned:',
    annoLineageFilter: 'Filter by lineage',
    annoFilterAll: 'All points',
    annoFilterEmpty: 'No points under this lineage',
    annoLegendDisc: 'Filled: annotation',
    annoLegendRing: 'Hollow: lineage point',
    annoReadonly: 'Built-in template point · read-only',
    annoGroup: 'Group',
    annoInd: 'Indications',
    annoMove: 'Reposition',
    annoMoveCancel: 'Cancel move',
    annoMoveHint: 'Click the body surface to place this point.',
    annoMoveDone: 'Point moved.',
    annoMirror: 'Create opposite side',
    annoMirrorAll: 'Fill all opposite sides',
    annoMirrorDone: 'Opposite side created.',
    annoMirrorExists: 'This pair already has both sides.',
    annoMirrorNone: 'No single-side points to fill.',
    annoBatch: 'Batch table',
    annoBatchPh: 'Paste rows: lineage, group, point, code, division, side, indications',
    annoBatchGo: 'Import table',
    annoBatchOK: 'Imported',
    annoBatchSkip: 'skipped',
    annoBatchNoText: 'Paste a table first.',
    annoBatchHint: 'Divisions: 一一 to 十三. Side B creates the left point only; fill the opposite side after you finish correcting.',

    annoLineageBadge: 'Lineage',
    annoReadonlyWhy: 'Template content stays as shipped; add your own lineage point to record changes.',
    annoDelConfirm: 'Click again to delete',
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
    rxExtraWhy: '此穴还没有 3D 座标；可用门派穴自建位置，之后就能在针方里显示。',
    rxcat_classic: '传统经穴',
    rxcat_classicThrough: '经穴＋透针',
    rxcat_classicOther: '经穴＋流派',
    rxcat_classicOtherThrough: '流派＋透针',
    rxTbTitle: '教材针方',
    rxTbHint: '教材照录：主穴、配穴与加减原文；未收刺法深度与操作处置，不作临床针刺指引。',
    rxTbMain: '主穴',
    rxTbAdjunct: '配穴',
    rxTbModify: '加减',
    rxTbPage: '页',
    rxTbCopy: '复制本方向',
    rxTbCopied: '已复制',
    rxTbLink: '复制链接',
    rxTbLinkCopied: '已复制链接',
    rxRandom: '抽一方',
    rxDongshi: '董氏奇穴 2D 图集（穴组与单穴）',
    rxSearch: '筛方名',
    niAlt: '课上另提的局部选项，不计入本方',
    rvTitle: '复习',
    rvHint: '每天十题，答对升一档，答错明天再出现；箱间隔 1、3、5、7、14、28 天。连对两次才算已掌握，但仍按箱间隔继续复习。配穴题难度按日轮换：易、中、难。',
    rvStart: '开始复习',
    rvNext: '下一题',
    rvQuit: '结束这轮',
    rvExport: '导出卡片',
    rvExportJson: '导出 JSON',
    rvQmer: '属于哪一条经',
    rvQloc: '定位是',
    rvQpart: '属于哪个分区',
    rvQind: '主治是',
    rvQmod: '加减是',
    rvQadj: '配穴是',
    rvQrx: '取穴是',
    rvRight: '答对了',
    rvWrong: '答错，正解是',
    rvDone: '这一轮结束',
    rvEmpty: '今天没有到期的卡',
    rvProgress: '第 {i} / {n} 题',
    rvAll: '全部',
    rvRoundScore: '本輪 {n} 題答對 {r} 題',
    rvWrongList: '本輪答錯',
    rvToday: '今日已答 {d} 题，正确 {r} 题',
    rvTypes: '各型正确率',
    rvKp: '穴 → 经脉',
    rvKpl: '穴 → 定位',
    rvKx: '奇穴 → 分区',
    rvKxl: '奇穴 → 定位',
    rvKxa: '奇穴 → 主治',
    rvKr: '方 → 取穴',
    rvKra: '方 → 配穴',
    rvKrm: '方 → 加减',
    rvQlocEx: '大概位置',
    rvTierLabel: '配穴难度',
    rvTierAuto: '自动',
    rvTierEasy: '易',
    rvTierMid: '中',
    rvTierHard: '难',
    rvTierFallback: '干扰不足，已降为{t}',
    annoLoc: '位置',
    rvTagMer: '经穴',
    rvTagEx: '奇穴',
    rvTagRx: '针方',
    rvWeak: '未掌握',
    rvLastWrong: '上次答错',
    rvPractice: '练这些',
    rvMore: '还有 {n} 张',
    groupPt: '{n} 点',
    blockTitle: '奇穴分区',
    blockAll: '全部',
    blockHeadNeck: '头颈',
    blockChestAbdomen: '胸腹',
    blockBack: '背',
    blockUpperLimb: '上肢',
    blockLowerLimb: '下肢',
    tcmTitle: '新中医针方',
    tcmHint: '站主口述记录的方子：取穴、透针方向、男左女右。未记深度、留针时间与疗效。',
    tcmMale: '男·左',
    tcmFemale: '女·右',
    tcmSide: '侧别',
    tcmThrough: '透针',
    tcmArea: '起针区',
    tcmBoth: '双',
    tcmBilateral: '双侧',
    tcmNeedle: '针法',

    niTitle: '倪师针方',
    niHint: '摘自《人纪·针灸》公开整理稿：课上提出的病症条件、点名的穴、所在节与页。未收进针角度深度，也不作疗效陈述，仅供师承复习。',
    niRef: '出处',
    niMain: '取穴',
    niNote: '课堂说明：',
    niNoPos: '模型未收此穴位置',
    niCopy: '复制本方向',
    rxFavTitle: '常用方',
    rxFavAdd: '收藏本方',
    rxFavDel: '取消收藏',
    rxTbModLight: '连加减穴一起亮',
    rxTbNoPattern: '方',
    rxIdxTitle: '见于这些方',
    rxIdxNone: '暂无',
    rxIdxMore: (n: number) => `另有 ${n} 方`,
    rxTbAshi: '主穴原为阿是穴（无固定位置），已剔除。',
    rxTbAdjTitle: '兼症配穴',
    rxTbTherapy: '其他疗法',
    rxTbRehab: '康复功能',
    rxTbPrevent: '预防要点',
    rxTbSafety: '安全提示',
    rxTbNoteLabel: '备注',
    tocTitle: '教材目录',
    tocChapters: '章级索引',
    tocHint: '教材目录的纸本页码；正文 PDF 页＝纸本页＋25。有教材方的病可点开该病分组，经络可隔离该经。',
    tocGo: '前往',
    tocNoList: '目前只节录到科级页码。',
    tocSearch: '篩章節或病名',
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
    annoLineageManage: '门派',
    annoLineageEmpty: '尚无门派',
    annoLineageNewPh: '新门派名称',
    annoLineageAdd: '新增',
    annoLineageTagAdd: '＋ 门派',
    annoLineageColor: '颜色',
    annoLineageReadonly: '内建 · 只读',
    annoLineageROBadge: '只读',
    annoLineageDelete: '删除门派',
    annoLineageNeedName: '请先输入门派名称',
    annoLineageDup: '已有同名门派，仍会新增一个独立门派',
    annoLineageConfirm: '再点一次 × 确认删除门派；其下的穴会保留，改为未指定门派。',
    annoLineageDeleted: '已删除门派，解除归属的穴：',
    annoLineageFilter: '按门派筛选',
    annoFilterAll: '全部穴',
    annoFilterEmpty: '此门派下暂无穴',
    annoLegendDisc: '实心：一般标注',
    annoLegendRing: '空心环：门派穴',
    annoReadonly: '内建范本穴 · 只读',
    annoGroup: '穴组',
    annoInd: '主治',
    annoMove: '重新定位',
    annoMoveCancel: '取消移动',
    annoMoveHint: '在体表点一下，把这个穴放到该处。',
    annoMoveDone: '已移动。',
    annoMirror: '生成对侧',
    annoMirrorAll: '补齐全部对侧',
    annoMirrorDone: '已生成对侧。',
    annoMirrorExists: '这一对已经有左右两侧。',
    annoMirrorNone: '没有需要补齐的单侧穴。',
    annoBatch: '批量表格',
    annoBatchPh: '粘贴表格：门派、穴组、穴名、代号、分区、侧别、主治',
    annoBatchGo: '汇入表格',
    annoBatchOK: '已汇入',
    annoBatchSkip: '略过',
    annoBatchNoText: '先贴上表格。',
    annoBatchHint: '分区用「一一」到「十三」。侧别 B 只建左侧，校正完再补对侧。',

    annoLineageBadge: '门派',
    annoReadonlyWhy: '范本内容保持原样；要记录自己的改动，请另建门派穴。',
    annoDelConfirm: '再点一次确认删除',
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
/** 給自檢與測試用的繁中字串表。 */
export const hantStrings = zhHant;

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
  // 切到繁中時自動自檢一次：新按鈕/新功能若漏了轉繁，主控台會直接列出漏字，
  // 不必等人肉走查才發現。不影響介面，只在 console 出聲。
  if (l === 'zh-Hant') setTimeout(() => { const r = auditHant(); if (r.leaks.length) console.warn('[zh-Hant] 殘留簡體', r); }, 60);
}
export const getLang = () => lang;
export const t = (): Strings => STR[lang];
export const onLang = (f: (l: Lang) => void) => { listeners.add(f); };

// 這些屬性的值會出現在介面上，也要一起轉繁（title 氣泡、placeholder、aria-label、alt）。
const TEXT_ATTRS = ['title', 'placeholder', 'aria-label', 'alt'] as const;

/** 遞迴把元素內文字節點與可見屬性轉繁，保留 <code>/<a> 等巢狀標籤結構。 */
function convertTree(node: HTMLElement) {
  for (const a of TEXT_ATTRS) {
    const v = node.getAttribute?.(a);
    if (v) node.setAttribute(a, toHant(v));
  }
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      if (child.textContent) child.textContent = toHant(child.textContent);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      convertTree(child as HTMLElement);
    }
  });
}

/** 為 HTML 中每一對 [data-l="zh"] 補一個 [data-l="zh-Hant"] 節點，文本與屬性由簡體轉繁。 */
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

export interface HantLeak { text: string; simp: string[] }

/**
 * 單字串自檢（第一種方式）：新功能的文案在開發時就丟進來檢查，
 * 回傳「是否全繁」與仍可轉換的簡體字；寫新字串時可當 assert 用。
 */
export function checkHantText(s: string): { ok: boolean; simp: string[] } {
  const simp = [...new Set([...s].filter((ch) => isSimpChar(ch)))];
  return { ok: simp.length === 0, simp };
}

/**
 * 繁中自檢（第二種方式）：掃描畫面上看得見的文字與可見屬性，找出仍帶簡體字（S2T 表有對應）的字串。
 * 傳入 root（選擇器或元素）就只掃那一塊版面，對應「新功能落在哪幾格就掃那幾格」。
 * 使用者自己輸入的內容（input/textarea 的值、標註列表的穴名）不算漏字，直接略過。
 */
export function auditHant(root?: string | HTMLElement): { leaks: HantLeak[]; checked: number; region: string } {
  const leaks: HantLeak[] = [];
  const seen = new Set<string>();
  const visible = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return (r.width > 0 || r.height > 0) && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };
  const skip = (el: HTMLElement | null) =>
    !el || ['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA'].includes(el.tagName) || !!el.closest('.anno-row');
  const add = (raw: string, where: string) => {
    const s = raw.trim();
    if (!s || seen.has(s)) return;
    const simp = [...new Set([...s].filter((ch) => isSimpChar(ch)))];
    if (!simp.length) return;
    seen.add(s);
    leaks.push({ text: `${where}｜${s.slice(0, 60)}`, simp });
  };
  const scope = typeof root === 'string'
    ? document.querySelector<HTMLElement>(root)
    : root ?? document.body;
  if (!scope) return { leaks: [], checked: 0, region: String(root) };
  scope.querySelectorAll<HTMLElement>('*').forEach((el) => {
    if (skip(el) || !visible(el)) return;
    for (const a of TEXT_ATTRS) {
      const v = el.getAttribute(a);
      if (v) add(v, `${el.tagName.toLowerCase()}@${a}`);
    }
  });
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  let checked = 0;
  while ((n = walker.nextNode())) {
    const pe = n.parentElement;
    if (skip(pe) || !visible(pe!)) continue;
    checked++;
    if (n.nodeValue) add(n.nodeValue, 'text');
  }
  return { leaks, checked, region: typeof root === 'string' ? root : 'body' };
}
