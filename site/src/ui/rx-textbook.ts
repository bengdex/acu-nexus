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
];

/** 科別分組（按教材出現序），供面板分節用。 */
export const TEXTBOOK_SECTIONS: string[] = ["内科", "妇科", "皮肤科", "外伤与其他"];

/** 病名分組（按教材出現序）。 */
export const TEXTBOOK_DISEASES: string[] = ["面痛", "感冒", "咳嗽", "哮喘", "心悸", "不寐", "泄泻", "带下病", "斑秃", "踝关节扭伤", "慢性疲劳综合征"];
