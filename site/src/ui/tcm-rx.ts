/**
 * 新中醫針方（私版）的型別與載入點。
 *
 * 這些方是使用者自己口述的私版內容，**不上公開站**：資料放在 `site/private/tcm-rx.local.ts`，
 * 該目錄不進版控，只有 `npm run build:local` 會透過 `virtual:private-rx` 把它打進產物。
 * 公開版（CI、GitHub Pages）拿到的是空表，整個「新中醫針方」節都不會出現。
 *
 * 一條方只描述「怎麼取、怎麼下、留什麼話」，不寫療效、不寫劑量、不作臨床指引。
 */

import { PRIVATE_RX } from 'virtual:private-rx';

export interface TcmRxThrough {
  /** 進針穴（361 穴碼）。 */
  from: string;
  /** 透向哪裡：'heel'＝同側腳後跟（跟腱正中）。 */
  to: 'heel';
  /** 進針點周圍的起針區半徑（mm）；0 表示不畫。 */
  areaRadius: number;
}

export interface TcmRx {
  id: string;
  name: string;
  school: string;
  /** 主要取穴（361 穴碼），照方的書寫順序。 */
  main: string[];
  /** 其中取雙側的穴碼；沒列到的按模型中線單點處理（任脈即如此）。 */
  double?: string[];
  /** 別名：穴碼 → 口述時用的另一個名字（如 水道 又名 強腎），方卡照樣標出來。 */
  alias?: Record<string, string>;
  /** 透針：一支針由 from 透到 to。 */
  through?: TcmRxThrough;
  /** 側別規則：男左女右＝依性別取同側單足。 */
  sideRule: 'maleLeftFemaleRight' | 'bilateral';
  /** 針法說明（使用者原話整理）。 */
  needle: string;
  /** 起針區說明。 */
  area: string;
  note: string;
  source: string;
}

export const TCM_RX: TcmRx[] = PRIVATE_RX;

export function tcmRxById(id: string): TcmRx | undefined {
  return TCM_RX.find((r) => r.id === id);
}
