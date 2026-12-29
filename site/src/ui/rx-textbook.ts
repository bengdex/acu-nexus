// 教材針方靜態表：由 scripts/build_rx_static.py 自 data/rx-textbook.v1.json 生成，請勿手改。
// 來源：梁繁榮、王華主編《針灸學》新世紀第五版（中國中醫藥出版社 2021）下篇針灸治療。
// 穴位一律記 361 穴碼；模型未收者（多為經外奇穴）列於 mainExtra／adjunctExtra，只作文獻對照。
// 方為教材照錄，不含刺法深度與操作處置，不作臨床針刺指引；阿是穴無固定位置已剔除。

export interface TextbookExtra { name: string; code: string }

export interface TextbookRx {
  id: string;
  section: string;
  disease: string;
  pattern: string;
  main: string[];
  adjunct: string[];
  mainExtra: TextbookExtra[];
  adjunctExtra: TextbookExtra[];
  modify: string;
  page: string;
  /** 教材原方含阿是穴（無固定位置，已剔除）；8 方有此旗標，其中 2 方主穴因此為空。 */
  ashiRemoved: boolean;
}

export const TEXTBOOK_RX: TextbookRx[] = [
  { id: "RX-TB-001", section: "内科", disease: "面痛", pattern: "", main: ["ST2", "ST7", "ST4", "LI4", "LR3", "ST44"], adjunct: [], mainExtra: [], adjunctExtra: [], modify: "眼部痛加攒竹、阳白；上颌痛加巨髎、颧髎；下颌痛加夹承浆、颊车。", page: "217", ashiRemoved: false },
  { id: "RX-TB-002", section: "内科", disease: "感冒", pattern: "风寒", main: ["LU7", "LI4", "GB20", "TE5"], adjunct: ["BL12", "BL13"], mainExtra: [{"name": "太阳", "code": "EX-HN5"}], adjunctExtra: [], modify: "夹湿加阴陵泉；夹暑加委中；头痛甚加印堂、头维；鼻塞甚加迎香；咽痛甚加少商；全身酸楚加身柱；体虚加足三里、关元。", page: "218", ashiRemoved: false },
  { id: "RX-TB-003", section: "内科", disease: "感冒", pattern: "风热", main: ["LU7", "LI4", "GB20", "TE5"], adjunct: ["LI11", "GV14"], mainExtra: [{"name": "太阳", "code": "EX-HN5"}], adjunctExtra: [], modify: "", page: "218", ashiRemoved: false },
  { id: "RX-TB-004", section: "内科", disease: "咳嗽", pattern: "外感｜风寒", main: ["BL13", "LU7", "LI4"], adjunct: ["BL12"], mainExtra: [], adjunctExtra: [], modify: "咽痛加少商。", page: "219", ashiRemoved: false },
  { id: "RX-TB-005", section: "内科", disease: "咳嗽", pattern: "外感｜风热", main: ["BL13", "LU7", "LI4"], adjunct: ["GV14", "GB20"], mainExtra: [], adjunctExtra: [], modify: "", page: "219", ashiRemoved: false },
  { id: "RX-TB-006", section: "内科", disease: "咳嗽", pattern: "内伤｜痰湿", main: ["BL13", "LU1", "LU9", "SP6"], adjunct: ["SP9", "ST40"], mainExtra: [], adjunctExtra: [], modify: "胸痛加膻中；胁痛加阳陵泉；咽干痒加太溪；咯血加孔最；盗汗加阴郄；浮肿、小便不利加阴陵泉、中极；气短乏力加足三里、气海。", page: "219", ashiRemoved: false },
  { id: "RX-TB-007", section: "内科", disease: "咳嗽", pattern: "内伤｜肝火", main: ["BL13", "LU1", "LU9", "SP6"], adjunct: ["LR2", "LU10"], mainExtra: [], adjunctExtra: [], modify: "", page: "219", ashiRemoved: false },
  { id: "RX-TB-008", section: "内科", disease: "咳嗽", pattern: "内伤｜肺阴亏", main: ["BL13", "LU1", "LU9", "SP6"], adjunct: ["BL43", "KI3"], mainExtra: [], adjunctExtra: [], modify: "", page: "219", ashiRemoved: false },
  { id: "RX-TB-009", section: "内科", disease: "哮喘", pattern: "实证｜风寒外袭", main: ["LU7", "LU5", "BL13", "LU1"], adjunct: ["BL12", "LI4"], mainExtra: [{"name": "定喘", "code": "EX-B1"}], adjunctExtra: [], modify: "喘甚加天突。", page: "220", ashiRemoved: false },
  { id: "RX-TB-010", section: "内科", disease: "哮喘", pattern: "实证｜痰热阻肺", main: ["LU7", "LU5", "BL13", "LU1"], adjunct: ["ST40", "LI11"], mainExtra: [{"name": "定喘", "code": "EX-B1"}], adjunctExtra: [], modify: "", page: "220", ashiRemoved: false },
  { id: "RX-TB-011", section: "内科", disease: "哮喘", pattern: "虚证｜肺气虚", main: ["BL13", "BL43", "BL23", "LU9", "KI3", "ST36"], adjunct: ["CV6", "CV17"], mainExtra: [{"name": "定喘", "code": "EX-B1"}], adjunctExtra: [], modify: "", page: "221", ashiRemoved: false },
  { id: "RX-TB-012", section: "内科", disease: "哮喘", pattern: "虚证｜肾气虚", main: ["BL13", "BL43", "BL23", "LU9", "KI3", "ST36"], adjunct: ["KI10", "CV4"], mainExtra: [{"name": "定喘", "code": "EX-B1"}], adjunctExtra: [], modify: "", page: "221", ashiRemoved: false },
  { id: "RX-TB-013", section: "内科", disease: "心悸", pattern: "心胆虚怯", main: ["PC6", "PC4", "HT7", "BL14", "CV17"], adjunct: ["BL15", "BL19"], mainExtra: [], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-014", section: "内科", disease: "心悸", pattern: "心脾两虚", main: ["PC6", "PC4", "HT7", "BL14", "CV17"], adjunct: ["BL15", "BL20"], mainExtra: [], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-015", section: "内科", disease: "心悸", pattern: "阴虚火旺", main: ["PC6", "PC4", "HT7", "BL14", "CV17"], adjunct: ["BL23", "KI3"], mainExtra: [], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-016", section: "内科", disease: "心悸", pattern: "水汽凌心", main: ["PC6", "PC4", "HT7", "BL14", "CV17"], adjunct: ["BL22", "CV9"], mainExtra: [], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-017", section: "内科", disease: "心悸", pattern: "心脉瘀阻", main: ["PC6", "PC4", "HT7", "BL14", "CV17"], adjunct: ["BL15", "BL17"], mainExtra: [], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-018", section: "内科", disease: "不寐", pattern: "肝火扰心", main: ["GV20", "HT7", "SP6", "KI6", "BL62"], adjunct: ["LR3", "LR2", "GB43"], mainExtra: [{"name": "安眠", "code": "教材未列"}], adjunctExtra: [], modify: "噩梦加厉兑、隐白；头晕加风池、悬钟；重症加神庭、印堂、四神聪。", page: "222", ashiRemoved: false },
  { id: "RX-TB-019", section: "内科", disease: "不寐", pattern: "心脾两虚", main: ["GV20", "HT7", "SP6", "KI6", "BL62"], adjunct: ["BL15", "BL20", "ST36"], mainExtra: [{"name": "安眠", "code": "教材未列"}], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-020", section: "内科", disease: "不寐", pattern: "心肾不交", main: ["GV20", "HT7", "SP6", "KI6", "BL62"], adjunct: ["BL15", "BL23", "KI3"], mainExtra: [{"name": "安眠", "code": "教材未列"}], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-021", section: "内科", disease: "不寐", pattern: "心胆气虚", main: ["GV20", "HT7", "SP6", "KI6", "BL62"], adjunct: ["BL15", "BL19"], mainExtra: [{"name": "安眠", "code": "教材未列"}], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-022", section: "内科", disease: "不寐", pattern: "脾胃不和", main: ["GV20", "HT7", "SP6", "KI6", "BL62"], adjunct: ["ST40", "CV12", "ST36"], mainExtra: [{"name": "安眠", "code": "教材未列"}], adjunctExtra: [], modify: "", page: "222", ashiRemoved: false },
  { id: "RX-TB-023", section: "内科", disease: "泄泻", pattern: "寒湿内盛", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["CV4", "CV9"], mainExtra: [], adjunctExtra: [], modify: "慢性泄泻加脾俞、足三里；久泻虚陷加百会；明显精神心理症状加神门、内关；泻下脓血加曲池、合谷、三阴交、内庭（教材记载，出现脓血便应就医）。", page: "235–236", ashiRemoved: false },
  { id: "RX-TB-024", section: "内科", disease: "泄泻", pattern: "湿热伤中", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["ST44", "LI11"], mainExtra: [], adjunctExtra: [], modify: "", page: "235", ashiRemoved: false },
  { id: "RX-TB-025", section: "内科", disease: "泄泻", pattern: "食滞胃肠", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["CV12", "CV11"], mainExtra: [], adjunctExtra: [], modify: "", page: "235", ashiRemoved: false },
  { id: "RX-TB-026", section: "内科", disease: "泄泻", pattern: "脾胃虚弱", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["BL20", "BL21"], mainExtra: [], adjunctExtra: [], modify: "", page: "235", ashiRemoved: false },
  { id: "RX-TB-027", section: "内科", disease: "泄泻", pattern: "肝气乘脾", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["BL18", "LR3"], mainExtra: [], adjunctExtra: [], modify: "", page: "235", ashiRemoved: false },
  { id: "RX-TB-028", section: "内科", disease: "泄泻", pattern: "肾阳虚衰", main: ["CV8", "ST25", "BL25", "ST37", "SP9"], adjunct: ["BL23", "GV4", "CV4"], mainExtra: [], adjunctExtra: [], modify: "", page: "235", ashiRemoved: false },
  { id: "RX-TB-043", section: "内科", disease: "中风", pattern: "中经络·肝阳暴亢", main: ["GV26", "PC6", "SP6", "HT1", "LU5", "BL40"], adjunct: ["LR3", "KI3"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-044", section: "内科", disease: "中风", pattern: "中经络·风痰阻络", main: ["GV26", "PC6", "SP6", "HT1", "LU5", "BL40"], adjunct: ["ST40", "GB20"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-045", section: "内科", disease: "中风", pattern: "中经络·痰热腑实", main: ["GV26", "PC6", "SP6", "HT1", "LU5", "BL40"], adjunct: ["LI11", "ST44", "ST40"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-046", section: "内科", disease: "中风", pattern: "中经络·气虚血瘀", main: ["GV26", "PC6", "SP6", "HT1", "LU5", "BL40"], adjunct: ["ST36", "CV6"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-047", section: "内科", disease: "中风", pattern: "中经络·阴虚风动", main: ["GV26", "PC6", "SP6", "HT1", "LU5", "BL40"], adjunct: ["KI3", "GB20"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-048", section: "内科", disease: "中风", pattern: "中脏腑·闭证", main: ["GV26", "GV20", "PC6"], adjunct: ["LU11", "LI1", "PC9", "TE1", "HT9", "SI1", "SP1", "LR1", "KI1", "GB44", "ST45", "BL67", "LI4", "LR3"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-049", section: "内科", disease: "中风", pattern: "中脏腑·脱证", main: ["GV26", "GV20", "PC6"], adjunct: ["CV4", "CV6", "CV8"], mainExtra: [], adjunctExtra: [], modify: "", page: "206", ashiRemoved: false },
  { id: "RX-TB-050", section: "内科", disease: "中风", pattern: "附·假性延髓麻痹", main: ["GV26", "CV23", "GB20", "TE17"], adjunct: [], mainExtra: [{"name": "金津", "code": "EX-HN12"}, {"name": "玉液", "code": "EX-HN13"}], adjunctExtra: [], modify: "", page: "207", ashiRemoved: false },
  { id: "RX-TB-051", section: "内科", disease: "面瘫", pattern: "风寒证", main: ["GB14", "SI18", "ST6", "ST4", "TE17", "LI4"], adjunct: ["GB20", "LU7"], mainExtra: [], adjunctExtra: [], modify: "人中沟歪斜配水沟；鼻唇沟浅配迎香；颏唇沟歪斜配承浆；眼闭不全配攒竹、昆仑；流泪配承泣；舌麻、味觉减退配廉泉；听觉过敏配听宫、中渚。", page: "212", ashiRemoved: false },
  { id: "RX-TB-052", section: "内科", disease: "面瘫", pattern: "风热证", main: ["GB14", "SI18", "ST6", "ST4", "TE17", "LI4"], adjunct: ["TE5", "LI11"], mainExtra: [], adjunctExtra: [], modify: "人中沟歪斜配水沟；鼻唇沟浅配迎香；颏唇沟歪斜配承浆；眼闭不全配攒竹、昆仑；流泪配承泣；舌麻、味觉减退配廉泉；听觉过敏配听宫、中渚。", page: "212", ashiRemoved: false },
  { id: "RX-TB-053", section: "内科", disease: "面瘫", pattern: "气血不足", main: ["GB14", "SI18", "ST6", "ST4", "TE17", "LI4"], adjunct: ["ST36", "CV6"], mainExtra: [], adjunctExtra: [], modify: "人中沟歪斜配水沟；鼻唇沟浅配迎香；颏唇沟歪斜配承浆；眼闭不全配攒竹、昆仑；流泪配承泣；舌麻、味觉减退配廉泉；听觉过敏配听宫、中渚。", page: "212", ashiRemoved: false },
  { id: "RX-TB-054", section: "内科", disease: "痹证", pattern: "行痹（风痹）", main: [], adjunct: ["BL17", "SP10"], mainExtra: [], adjunctExtra: [], modify: "", page: "213", ashiRemoved: true },
  { id: "RX-TB-055", section: "内科", disease: "痹证", pattern: "痛痹（寒痹）", main: [], adjunct: ["BL23", "GV3"], mainExtra: [], adjunctExtra: [], modify: "", page: "213", ashiRemoved: true },
  { id: "RX-TB-056", section: "内科", disease: "痹证", pattern: "著痹（湿痹）", main: [], adjunct: ["SP9", "ST36"], mainExtra: [], adjunctExtra: [], modify: "", page: "213", ashiRemoved: true },
  { id: "RX-TB-057", section: "内科", disease: "痹证", pattern: "热痹", main: [], adjunct: ["GV14", "LI11"], mainExtra: [], adjunctExtra: [], modify: "", page: "213", ashiRemoved: true },
  { id: "RX-TB-058", section: "内科", disease: "颈椎病（项痹）", pattern: "风寒痹阻", main: ["BL10", "SI3", "BL62"], adjunct: ["BL12", "GV14"], mainExtra: [{"name": "夹脊", "code": "EX-B2"}], adjunctExtra: [], modify: "附辨经加穴：督脉、足太阳经证配风府、昆仑；手太阳经证配小海、少泽；手阳明经证配肩髃、曲池、合谷。兼症：头晕头痛配百会、风池；恶心呕吐配中脘、内关；耳鸣耳聋配听宫、外关。", page: "271", ashiRemoved: true },
  { id: "RX-TB-059", section: "内科", disease: "颈椎病（项痹）", pattern: "劳伤血瘀", main: ["BL10", "SI3", "BL62"], adjunct: ["BL17", "LI4"], mainExtra: [{"name": "夹脊", "code": "EX-B2"}], adjunctExtra: [], modify: "附辨经加穴：督脉、足太阳经证配风府、昆仑；手太阳经证配小海、少泽；手阳明经证配肩髃、曲池、合谷。兼症：头晕头痛配百会、风池；恶心呕吐配中脘、内关；耳鸣耳聋配听宫、外关。", page: "271", ashiRemoved: true },
  { id: "RX-TB-060", section: "内科", disease: "颈椎病（项痹）", pattern: "肝肾亏虚", main: ["BL10", "SI3", "BL62"], adjunct: ["BL18", "BL23"], mainExtra: [{"name": "夹脊", "code": "EX-B2"}], adjunctExtra: [], modify: "附辨经加穴：督脉、足太阳经证配风府、昆仑；手太阳经证配小海、少泽；手阳明经证配肩髃、曲池、合谷。兼症：头晕头痛配百会、风池；恶心呕吐配中脘、内关；耳鸣耳聋配听宫、外关。", page: "271", ashiRemoved: true },
  { id: "RX-TB-061", section: "内科", disease: "落枕", pattern: "督脉、太阳经证", main: ["BL10"], adjunct: ["SI3", "BL60"], mainExtra: [{"name": "外劳宫", "code": "EX-UE8"}], adjunctExtra: [], modify: "兼症：肩痛配肩髃，背痛配天宗。", page: "273", ashiRemoved: true },
  { id: "RX-TB-062", section: "内科", disease: "落枕", pattern: "少阳经证", main: ["BL10"], adjunct: ["GB21", "TE5"], mainExtra: [{"name": "外劳宫", "code": "EX-UE8"}], adjunctExtra: [], modify: "兼症：肩痛配肩髃，背痛配天宗。", page: "273", ashiRemoved: true },
  { id: "RX-TB-072", section: "内科", disease: "郁证", pattern: "肝气郁结", main: ["GV20", "HT7", "LR3", "PC6", "CV17"], adjunct: ["LR14", "BL18"], mainExtra: [{"name": "印堂", "code": "EX-HN3"}], adjunctExtra: [], modify: "", page: "223", ashiRemoved: false },
  { id: "RX-TB-073", section: "内科", disease: "郁证", pattern: "心脾两虚", main: ["GV20", "HT7", "LR3", "PC6", "CV17"], adjunct: ["BL15", "BL20"], mainExtra: [{"name": "印堂", "code": "EX-HN3"}], adjunctExtra: [], modify: "", page: "223", ashiRemoved: false },
  { id: "RX-TB-029", section: "妇科", disease: "带下病", pattern: "肾虚不固", main: ["GB26", "CV3", "BL30", "SP6", "SP9"], adjunct: ["CV4", "BL23"], mainExtra: [], adjunctExtra: [], modify: "", page: "250", ashiRemoved: false },
  { id: "RX-TB-030", section: "妇科", disease: "带下病", pattern: "脾虚湿盛", main: ["GB26", "CV3", "BL30", "SP6", "SP9"], adjunct: ["CV6", "ST36", "BL20"], mainExtra: [], adjunctExtra: [], modify: "", page: "250", ashiRemoved: false },
  { id: "RX-TB-031", section: "妇科", disease: "带下病", pattern: "湿热下注", main: ["GB26", "CV3", "BL30", "SP6", "SP9"], adjunct: ["ST28", "BL32", "LR2"], mainExtra: [], adjunctExtra: [], modify: "", page: "250", ashiRemoved: false },
  { id: "RX-TB-032", section: "皮肤科", disease: "斑秃", pattern: "气血两虚", main: ["GV20", "GB20", "BL17", "LU9"], adjunct: ["ST36", "SP6"], mainExtra: [], adjunctExtra: [], modify: "", page: "265", ashiRemoved: true },
  { id: "RX-TB-033", section: "皮肤科", disease: "斑秃", pattern: "肝肾不足", main: ["GV20", "GB20", "BL17", "LU9"], adjunct: ["BL18", "BL23"], mainExtra: [], adjunctExtra: [], modify: "", page: "265", ashiRemoved: true },
  { id: "RX-TB-034", section: "皮肤科", disease: "斑秃", pattern: "气滞血瘀", main: ["GV20", "GB20", "BL17", "LU9"], adjunct: ["LR3", "SP10"], mainExtra: [], adjunctExtra: [], modify: "", page: "265", ashiRemoved: true },
  { id: "RX-TB-035", section: "皮肤科", disease: "斑秃", pattern: "血热生风", main: ["GV20", "GB20", "BL17", "LU9"], adjunct: ["SP10", "SP6"], mainExtra: [], adjunctExtra: [], modify: "", page: "265", ashiRemoved: true },
  { id: "RX-TB-036", section: "外伤与其他", disease: "踝关节扭伤", pattern: "急性期｜足少阳经筋及阳𫏋脉证", main: ["TE4"], adjunct: ["GB39", "GB40", "BL62"], mainExtra: [], adjunctExtra: [], modify: "教材此处以扭伤 24 小时内作为急性期分支。", page: "280", ashiRemoved: true },
  { id: "RX-TB-037", section: "外伤与其他", disease: "踝关节扭伤", pattern: "急性期｜足太阴经筋及阴𫏋脉证", main: ["LU9"], adjunct: ["SP6", "SP5", "KI6"], mainExtra: [], adjunctExtra: [], modify: "参同病急性期口径。", page: "280", ashiRemoved: true },
  { id: "RX-TB-038", section: "外伤与其他", disease: "踝关节扭伤", pattern: "恢复期｜足少阳经筋及阳𫏋脉证", main: [], adjunct: ["GB40", "GB41", "BL62"], mainExtra: [], adjunctExtra: [], modify: "教材此处以扭伤 24 小时后作为恢复期分支，不作自行治疗指引。", page: "281", ashiRemoved: true },
  { id: "RX-TB-039", section: "外伤与其他", disease: "踝关节扭伤", pattern: "恢复期｜足太阴经筋及阴𫏋脉证", main: [], adjunct: ["SP5", "KI6", "KI5"], mainExtra: [], adjunctExtra: [], modify: "参同病恢复期口径。", page: "281", ashiRemoved: true },
  { id: "RX-TB-040", section: "外伤与其他", disease: "慢性疲劳综合征", pattern: "肝气郁结", main: ["GV20", "CV4", "BL23", "ST36", "SP6", "LR3"], adjunct: ["LR14", "CV17"], mainExtra: [], adjunctExtra: [], modify: "失眠心悸加内关、照海；健忘加印堂、水沟；头晕、注意力不集中加四神聪、悬钟。", page: "295", ashiRemoved: false },
  { id: "RX-TB-041", section: "外伤与其他", disease: "慢性疲劳综合征", pattern: "脾气虚弱", main: ["GV20", "CV4", "BL23", "ST36", "SP6", "LR3"], adjunct: ["BL20"], mainExtra: [], adjunctExtra: [], modify: "", page: "295", ashiRemoved: false },
  { id: "RX-TB-042", section: "外伤与其他", disease: "慢性疲劳综合征", pattern: "心肾不交", main: ["GV20", "CV4", "BL23", "ST36", "SP6", "LR3"], adjunct: ["HT7", "KI3"], mainExtra: [], adjunctExtra: [], modify: "", page: "295", ashiRemoved: false },
  { id: "RX-TB-063", section: "妇儿科", disease: "月经不调", pattern: "月经后期·实寒（寒凝）", main: ["CV6", "SP6", "ST29"], adjunct: ["ST25", "CV8"], mainExtra: [], adjunctExtra: [{"name": "子宫", "code": "EX-CA1"}], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-064", section: "妇儿科", disease: "月经不调", pattern: "月经后期·虚寒", main: ["CV6", "SP6", "ST29"], adjunct: ["GV4", "CV4"], mainExtra: [], adjunctExtra: [], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-065", section: "妇儿科", disease: "月经不调", pattern: "月经先期·实热", main: ["CV4", "SP10", "SP6", "SP8"], adjunct: ["LI11", "LR3"], mainExtra: [], adjunctExtra: [], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-066", section: "妇儿科", disease: "月经不调", pattern: "月经先期·虚热", main: ["CV4", "SP10", "SP6", "SP8"], adjunct: ["KI3"], mainExtra: [], adjunctExtra: [], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-067", section: "妇儿科", disease: "月经不调", pattern: "月经先期·气虚", main: ["CV4", "SP10", "SP6", "SP8"], adjunct: ["ST36", "CV6", "BL20"], mainExtra: [], adjunctExtra: [], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-068", section: "妇儿科", disease: "月经不调", pattern: "先后无定期·肝郁", main: ["CV4", "SP6", "BL18"], adjunct: ["LR14", "LR3"], mainExtra: [], adjunctExtra: [], modify: "", page: "245", ashiRemoved: false },
  { id: "RX-TB-069", section: "五官科", disease: "耳鸣耳聋", pattern: "肝胆火旺（实证）", main: ["GB2", "TE17", "TE3", "GB43"], adjunct: ["LR2", "GB40"], mainExtra: [], adjunctExtra: [], modify: "", page: "284", ashiRemoved: false },
  { id: "RX-TB-070", section: "五官科", disease: "耳鸣耳聋", pattern: "肾精亏虚（虚证）", main: ["SI19", "TE17", "KI3", "BL23"], adjunct: [], mainExtra: [], adjunctExtra: [], modify: "", page: "284", ashiRemoved: false },
  { id: "RX-TB-071", section: "五官科", disease: "耳鸣耳聋", pattern: "外感风邪（实证）", main: ["GB2", "TE17", "TE3", "GB43"], adjunct: ["GB20", "TE5"], mainExtra: [], adjunctExtra: [], modify: "", page: "284", ashiRemoved: false },
];

/** 科別分組（按教材出現序），供面板分節用。 */
export const TEXTBOOK_SECTIONS: string[] = ["内科", "妇科", "皮肤科", "外伤与其他", "妇儿科", "五官科"];

/** 病名分組（按教材出現序）。 */
export const TEXTBOOK_DISEASES: string[] = ["面痛", "感冒", "咳嗽", "哮喘", "心悸", "不寐", "泄泻", "带下病", "斑秃", "踝关节扭伤", "慢性疲劳综合征", "中风", "面瘫", "痹证", "颈椎病（项痹）", "落枕", "月经不调", "耳鸣耳聋", "郁证"];

export interface TextbookNoteAdjunct { when: string; codes: string[]; extra: TextbookExtra[]; through?: string }

export interface TextbookNote {
  disease: string;
  section: string;
  page: string;
  adjuncts: TextbookNoteAdjunct[];
  therapies: string[];
  rehab: string[];
  prevent: string[];
  safety: string;
  note: string;
}

/** 兼症配穴与其他疗法（教材照录），按病存放，面板在病组末尾显示。 */
export const TEXTBOOK_NOTES: TextbookNote[] = [
  { disease: "中风", section: "内科病证", page: "206–207", adjuncts: [{"when": "口角歪斜", "codes": ["ST6", "ST4"], "extra": []}, {"when": "上肢不遂", "codes": ["LI15", "LI10", "LI4"], "extra": []}, {"when": "下肢不遂", "codes": ["GB30", "GB34", "SP9", "GB31", "ST36", "ST41"], "extra": []}, {"when": "头晕", "codes": ["GB20", "GB12", "BL10"], "extra": []}, {"when": "足内翻", "codes": ["GB40", "KI6"], "extra": [], "through": "丘墟透照海"}, {"when": "便秘", "codes": ["ST25", "ST40", "TE6"], "extra": []}, {"when": "复视", "codes": ["GB20", "BL10", "BL1"], "extra": [{"name": "球后", "code": "EX-HN7"}]}, {"when": "尿失禁或尿潴留", "codes": ["CV3", "CV2", "CV4"], "extra": []}], therapies: ["头针法（顶颞前斜线、顶旁1线、顶旁2线）", "穴位注射", "电针"], rehab: ["运动功能康复", "语言功能康复", "吞咽功能康复"], prevent: ["控制高血压", "改善饮食"], safety: "教材复习用，不是自行施针或急救指引。突发口歪、单侧无力、语言障碍或意识改变应立即就医，不可因针灸延误中风急救。", note: "“足内翻”原书作“丘墟透照海”，模型以丘墟、照海两穴标示，不画透针线。" },
];
