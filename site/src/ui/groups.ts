// 特定穴（常見穴位分組）靜態對照表。
// 資料集 points.json 僅有 meridian/index 欄位，分組成員以標準穴碼表寫死於程式碼，不新增資料檔。
// 分組間不互斥（如太淵同時屬五輸、原穴、八會），呼叫端以篩選方式處理重疊。

export type ShuRole = 'well' | 'spring' | 'stream' | 'river' | 'sea';

// 十二經簡稱（五輸穴-肺標籤用；英文直接使用 meridianName 的器官名）
export const MER_ZH_SHORT: Record<string, string> = {
  LU: '肺', LI: '大肠', ST: '胃', SP: '脾', HT: '心', SI: '小肠',
  BL: '膀胱', KI: '肾', PC: '心包', TE: '三焦', GB: '胆', LR: '肝',
};

// 五輸穴角色（井、滎、輸、經、合），順序即經氣流注順序
export const SHU_ROLES: ShuRole[] = ['well', 'spring', 'stream', 'river', 'sea'];

export interface ShuPoint { code: string; role: ShuRole }
export interface ShuSub {
  mer: string;            // 經脈碼，如 LU
  points: ShuPoint[];     // 固定 5 穴，依井滎輸經合排序
}

// 五輸穴：十二經各一組（五輸穴-肺等），每組 5 穴
export const SHU_SUBS: ShuSub[] = [
  { mer: 'LU', points: [ { code: 'LU11', role: 'well' }, { code: 'LU10', role: 'spring' }, { code: 'LU9', role: 'stream' }, { code: 'LU8', role: 'river' }, { code: 'LU5', role: 'sea' } ] },
  { mer: 'LI', points: [ { code: 'LI1', role: 'well' }, { code: 'LI2', role: 'spring' }, { code: 'LI3', role: 'stream' }, { code: 'LI5', role: 'river' }, { code: 'LI11', role: 'sea' } ] },
  { mer: 'ST', points: [ { code: 'ST45', role: 'well' }, { code: 'ST44', role: 'spring' }, { code: 'ST43', role: 'stream' }, { code: 'ST41', role: 'river' }, { code: 'ST36', role: 'sea' } ] },
  { mer: 'SP', points: [ { code: 'SP1', role: 'well' }, { code: 'SP2', role: 'spring' }, { code: 'SP3', role: 'stream' }, { code: 'SP5', role: 'river' }, { code: 'SP9', role: 'sea' } ] },
  { mer: 'HT', points: [ { code: 'HT9', role: 'well' }, { code: 'HT8', role: 'spring' }, { code: 'HT7', role: 'stream' }, { code: 'HT4', role: 'river' }, { code: 'HT3', role: 'sea' } ] },
  { mer: 'SI', points: [ { code: 'SI1', role: 'well' }, { code: 'SI2', role: 'spring' }, { code: 'SI3', role: 'stream' }, { code: 'SI5', role: 'river' }, { code: 'SI8', role: 'sea' } ] },
  { mer: 'BL', points: [ { code: 'BL67', role: 'well' }, { code: 'BL66', role: 'spring' }, { code: 'BL65', role: 'stream' }, { code: 'BL60', role: 'river' }, { code: 'BL54', role: 'sea' } ] },
  { mer: 'KI', points: [ { code: 'KI1', role: 'well' }, { code: 'KI2', role: 'spring' }, { code: 'KI3', role: 'stream' }, { code: 'KI7', role: 'river' }, { code: 'KI10', role: 'sea' } ] },
  { mer: 'PC', points: [ { code: 'PC9', role: 'well' }, { code: 'PC8', role: 'spring' }, { code: 'PC7', role: 'stream' }, { code: 'PC5', role: 'river' }, { code: 'PC3', role: 'sea' } ] },
  { mer: 'TE', points: [ { code: 'TE1', role: 'well' }, { code: 'TE2', role: 'spring' }, { code: 'TE3', role: 'stream' }, { code: 'TE6', role: 'river' }, { code: 'TE10', role: 'sea' } ] },
  { mer: 'GB', points: [ { code: 'GB44', role: 'well' }, { code: 'GB43', role: 'spring' }, { code: 'GB41', role: 'stream' }, { code: 'GB38', role: 'river' }, { code: 'GB34', role: 'sea' } ] },
  { mer: 'LR', points: [ { code: 'LR1', role: 'well' }, { code: 'LR2', role: 'spring' }, { code: 'LR3', role: 'stream' }, { code: 'LR4', role: 'river' }, { code: 'LR8', role: 'sea' } ] },
];

export interface SimpleGroup {
  id: string;
  codes: string[];
}

// 其餘 8 組（五輸穴以外），id 同時作 i18n 鍵
export const SIMPLE_GROUPS: SimpleGroup[] = [
  { id: 'yuan', codes: ['LU9', 'LI4', 'ST42', 'SP3', 'HT7', 'SI4', 'BL64', 'KI3', 'PC7', 'TE4', 'GB40', 'LR3'] },
  { id: 'luo', codes: ['LU7', 'LI6', 'ST40', 'SP4', 'HT5', 'SI7', 'BL58', 'KI4', 'PC6', 'TE5', 'GB37', 'LR5', 'GV1', 'CV15', 'SP21'] },
  { id: 'xi', codes: ['LU6', 'LI7', 'ST34', 'SP8', 'HT6', 'SI6', 'BL63', 'KI5', 'PC4', 'TE7', 'GB36', 'LR6', 'KI8', 'BL59', 'KI9', 'GB35'] },
  { id: 'backShu', codes: ['BL13', 'BL14', 'BL15', 'BL18', 'BL19', 'BL20', 'BL21', 'BL22', 'BL23', 'BL25', 'BL27', 'BL28'] },
  { id: 'frontMu', codes: ['LU1', 'LR14', 'GB24', 'LR13', 'GB25', 'CV17', 'CV12', 'CV5', 'CV4', 'ST25', 'CV3', 'CV14'] },
  { id: 'hui', codes: ['LR13', 'CV12', 'CV17', 'BL17', 'GB34', 'LU9', 'BL11', 'GB39'] },
  { id: 'lowerSea', codes: ['ST36', 'ST37', 'ST39', 'BL40', 'GB34', 'BL39'] },
  { id: 'eightVessel', codes: ['SP4', 'PC6', 'SI3', 'BL62', 'GB41', 'TE5', 'LU7', 'KI6'] },
];

// 首穴、尾穴：每條經絡（十四經）流注的第一點與最後一點。兩者各自成組（各 14 點），不併為一組。
export type EndpointRole = 'first' | 'last';
export interface EndpointPoint { code: string; role: EndpointRole }
export const ENDPOINT_GROUP: EndpointPoint[] = [
  { code: 'LU1', role: 'first' }, { code: 'LU11', role: 'last' },
  { code: 'LI1', role: 'first' }, { code: 'LI20', role: 'last' },
  { code: 'ST1', role: 'first' }, { code: 'ST45', role: 'last' },
  { code: 'SP1', role: 'first' }, { code: 'SP21', role: 'last' },
  { code: 'HT1', role: 'first' }, { code: 'HT9', role: 'last' },
  { code: 'SI1', role: 'first' }, { code: 'SI19', role: 'last' },
  { code: 'BL1', role: 'first' }, { code: 'BL67', role: 'last' },
  { code: 'KI1', role: 'first' }, { code: 'KI27', role: 'last' },
  { code: 'PC1', role: 'first' }, { code: 'PC9', role: 'last' },
  { code: 'TE1', role: 'first' }, { code: 'TE23', role: 'last' },
  { code: 'GB1', role: 'first' }, { code: 'GB44', role: 'last' },
  { code: 'LR1', role: 'first' }, { code: 'LR14', role: 'last' },
  { code: 'GV1', role: 'first' }, { code: 'GV28', role: 'last' },
  { code: 'CV1', role: 'first' }, { code: 'CV24', role: 'last' },
];

// 首穴 14 點、尾穴 14 點（角色分別為 first / last）
export const FIRST_POINTS: EndpointPoint[] = ENDPOINT_GROUP.filter((p) => p.role === 'first');
export const LAST_POINTS: EndpointPoint[] = ENDPOINT_GROUP.filter((p) => p.role === 'last');

// 分組選擇 id：'shu'（五輸全體 60 穴）、'shu:<mer>' 或 simple group id；本模組提供解析後的穴碼
export function codesOfSelection(sel: string): string[] {
  if (sel === 'shu') return SHU_SUBS.flatMap((s) => s.points.map((p) => p.code));
  if (sel.startsWith('shu:')) {
    const mer = sel.slice(4);
    return SHU_SUBS.find((s) => s.mer === mer)?.points.map((p) => p.code) ?? [];
  }
  if (sel === 'firsts') return FIRST_POINTS.map((p) => p.code);
  if (sel === 'lasts') return LAST_POINTS.map((p) => p.code);
  // 'endpoints' 保留為首＋尾聯集（舊呼叫端與整體檢查用）
  if (sel === 'endpoints') return ENDPOINT_GROUP.map((p) => p.code);
  // 未知分組回空集合：面板寧可少亮幾個點，也不能整頁因一個壞 id 掛掉
  return SIMPLE_GROUPS.find((g) => g.id === sel)?.codes ?? [];
}

// 全部分組（五輸整體、首穴、尾穴各自計一組）的穴碼聯集，供測試與整體檢查
export const ALL_GROUP_CODES: string[] = [
  ...new Set([
    ...SHU_SUBS.flatMap((s) => s.points.map((p) => p.code)),
    ...SIMPLE_GROUPS.flatMap((g) => g.codes),
    ...ENDPOINT_GROUP.map((p) => p.code),
  ]),
];
