// 倪師針方靜態表：由 scripts/build_ni_static.py 自 data/ni-formulas.v1.json 生成，請勿手改。
// 來源：倪海厦《人紀·針灸》公開整理稿；使用者整理的師承學習索引 11 條。
// 僅摘錄病症條件、取穴組成與出處節頁；不含進針角度、深度、操作順序，亦不作療效陳述。

export interface NiBranch { when: string; codes: string[] }
export interface NiExtra { name: string; code: string }

export interface NiFormula {
  id: string;
  section: string;
  condition: string;
  branches: NiBranch[];
  extra: NiExtra[];
  note: string;
  ref: string;
  page: string;
}

export const NI_FORMULAS: NiFormula[] = [
  {
    id: "RX-NH-001",
    section: "肩颈、腰背与足跟",
    condition: "肩痛、前抬受限",
    branches: [{ when: "新痛", codes: ["LI2"] }, { when: "久痛", codes: ["LI11"] }],
    extra: [],
    note: "限课中按手阳明大肠经归类的例子；依新久分开选穴。",
    ref: "§5.7、§10.5",
    page: "52、102",
  },
  {
    id: "RX-NH-002",
    section: "肩颈、腰背与足跟",
    condition: "落枕",
    branches: [{ when: "", codes: ["LI10"] }],
    extra: [],
    note: "未列。此处是手三里，不是足三里。",
    ref: "§5.7.1",
    page: "53",
  },
  {
    id: "RX-NH-003",
    section: "肩颈、腰背与足跟",
    condition: "腰扭伤",
    branches: [{ when: "", codes: ["LI10"] }],
    extra: [],
    note: "未列。这是手三里段的扭伤示例，与下列腰背痛分部不同。",
    ref: "§5.7.1",
    page: "53",
  },
  {
    id: "RX-NH-004",
    section: "肩颈、腰背与足跟",
    condition: "腰背痛：正中或脊旁",
    branches: [{ when: "正中", codes: ["SI3"] }, { when: "脊旁", codes: ["BL40"] }],
    extra: [],
    note: "脊旁例另提合阳可辅助委中；不把三穴并成一方。",
    ref: "§10.27、§10.27.2",
    page: "117–119",
  },
  {
    id: "RX-NH-005",
    section: "肩颈、腰背与足跟",
    condition: "后足跟痛",
    branches: [{ when: "", codes: ["PC7"] }],
    extra: [],
    note: "未列。课中另在承山段提到足跟痛，非同方必加。",
    ref: "§10.28、§12.3",
    page: "119、135",
  },
  {
    id: "RX-NH-006",
    section: "五官、消化、妇科与睡眠",
    condition: "牙痛：上牙或下牙",
    branches: [{ when: "上牙", codes: ["LI4"] }, { when: "下牙", codes: ["ST44"] }],
    extra: [],
    note: "上下皆痛可并列合谷、内庭；颊车、下关是另提的局部选项。",
    ref: "§6.17",
    page: "70",
  },
  {
    id: "RX-NH-007",
    section: "五官、消化、妇科与睡眠",
    condition: "鼻塞",
    branches: [{ when: "", codes: ["LI20", "LI4"] }],
    extra: [],
    note: "在膀胱经通天段，另举加通天的组合。",
    ref: "§5.10、§10.3",
    page: "54、100",
  },
  {
    id: "RX-NH-008",
    section: "五官、消化、妇科与睡眠",
    condition: "胃脘痛：课中胃痛例",
    branches: [{ when: "", codes: ["SP4", "PC6"] }],
    extra: [],
    note: "足三里、中脘。这组是胃痛示例，不套用于原因不明的胸痛。",
    ref: "§12.2",
    page: "135",
  },
  {
    id: "RX-NH-009",
    section: "五官、消化、妇科与睡眠",
    condition: "便秘：实候举例",
    branches: [{ when: "", codes: ["TE6", "KI6"] }],
    extra: [],
    note: "若按课中所述小肠积滞、便干如粒的例子，另列关元、巨阙、章门；不是通用配穴。",
    ref: "臨床篇第 22 節",
    page: "206–207",
  },
  {
    id: "RX-NH-010",
    section: "五官、消化、妇科与睡眠",
    condition: "痛经：经期疼痛例",
    branches: [{ when: "", codes: ["SP6"] }],
    extra: [],
    note: "仍有疼痛时，课中再举血海。另述灸法的穴组，不并作同一针方。",
    ref: "臨床篇第 26 節",
    page: "209–210",
  },
  {
    id: "RX-NH-011",
    section: "五官、消化、妇科与睡眠",
    condition: "失眠：奇穴示例",
    branches: [{ when: "", codes: [] }],
    extra: [{ name: "安眠", code: "" }],
    note: "未列。这里保留课堂命名，不直接映射到其他数据库的同名穴。",
    ref: "§10.4",
    page: "101",
  },
];

/** 該方所有分支的穴碼聯集（亮燈與隔離用）。 */
export function niCodes(f: NiFormula): string[] {
  const out: string[] = [];
  for (const b of f.branches) for (const c of b.codes) if (!out.includes(c)) out.push(c);
  return out;
}
