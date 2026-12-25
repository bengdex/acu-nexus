/**
 * 教材奇穴的五個分區。
 *
 * 《針灸學》第三章第十五節把常用經外奇穴分成頭頸、胸腹、背、上肢、下肢五塊；
 * 資料檔 items[].part 記的是細部位（head、hand、backWaist…），這裡負責併成五區，
 * 讓面板上的分區鈕、3D 顯隱與搜尋共用同一份映射，不在各處重寫一份 if。
 */

export type ExtraBlock = 'head_neck' | 'chest_abdomen' | 'back' | 'upper_limb' | 'lower_limb';

/** 面板上的排序：由上而下，與教材章節順序一致。 */
export const EXTRA_BLOCKS: ExtraBlock[] = ['head_neck', 'chest_abdomen', 'back', 'upper_limb', 'lower_limb'];

/** 細部位 → 分區。 */
export const BLOCK_OF_PART: Record<string, ExtraBlock> = {
  head: 'head_neck',
  neck: 'head_neck',
  chestAbdomen: 'chest_abdomen',
  chest: 'chest_abdomen',
  abdomen: 'chest_abdomen',
  backWaist: 'back',
  back: 'back',
  waist: 'back',
  sacrum: 'back',
  shoulder: 'upper_limb',
  upperArm: 'upper_limb',
  forearm: 'upper_limb',
  hand: 'upper_limb',
  thigh: 'lower_limb',
  knee: 'lower_limb',
  lowerLeg: 'lower_limb',
  foot: 'lower_limb',
};

/** 查不到就回 null（資料改版多出部位時，該穴只是不歸區，不會被塞到錯的區）。 */
export function blockOfPart(part: string | undefined | null): ExtraBlock | null {
  if (!part) return null;
  return BLOCK_OF_PART[part] ?? null;
}
