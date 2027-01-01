import * as THREE from 'three';
import type { Atlas, Point } from '../data';
import { boneName, url } from '../data';
import { MERIDIANS, MERIDIAN, LAYERS, meridianName, type LayerId } from '../palette';
import { getLang, onLang, setLang, t, type Lang } from '../i18n';
import { SITE_URL } from '../config';
import { parseRxHash, rxHashOf, rxUrlOf } from './rx-hash';
import { Viewer, VIEW_DIR, type View } from '../viewer/viewer';
import { SearchBox, searchCodes } from './search';
import { blockOfPart, EXTRA_BLOCKS } from './extra-blocks';
import { TCM_RX, tcmRxById, type TcmRx } from './tcm-rx';
import { zhDisplay, zhLangAttr, isZh, toHant, foldZh } from './zh';
import { locationText, boneZh, mmToCun, MM_PER_CUN } from './bone';
import { nearbyIndices, NEARBY_RADII_CUN } from './nearby';
import { PARTS, PART_BY_ID, partBox, samplePoints, type Face, type PartSide, type PartDef } from '../parts';
import { SHU_SUBS, SIMPLE_GROUPS, ENDPOINT_GROUP, FIRST_POINTS, LAST_POINTS, codesOfSelection, MER_ZH_SHORT } from './groups';
import { PRESCRIPTIONS, RX_CATEGORIES, rxPoints } from './prescriptions';
import { TEXTBOOK_NOTES, TEXTBOOK_RX, TEXTBOOK_DISEASES, type TextbookRx } from './rx-textbook';
import { WEB_RX, WEB_RX_SOURCES, WEB_RX_DISEASES, type WebRx, type WebRxPoint } from './rx-web';
import { POINT_LOC } from './point-loc';
import { TOC_CHAPTERS, TOC_GROUPS, TOC_SECTIONS } from './rx-toc';
import { rxIndexSlices, rxTitle } from './rx-index';
import { NI_FORMULAS, niCodes, type NiFormula } from './ni-formulas';
import { isModifyQuestion, splitModify, type ModifyDictEntry } from './rx-modify';
import { buildOptions, bumpDaily, dailyDeck, dueIds, grade, lastWrongIds, loadDaily, loadStats, mixDeck, raTierOfDay, rng, saveDaily, saveStats, seedOf, typeStats, weakIds, type Daily, type Stats } from './review';
import { loadFavs, persistFavs, toggleFav } from './rx-fav';
import { loadCustomRx, persistCustomRx, mergeCodes, newCustomId, type CustomRx } from './custom-rx';
import { loadDoc, persistDoc, distMm, newAnnoId, exportJSON, importJSON, appendDoc, mirrorSide, emptyDoc, ANNO_BACKUP_KEY, type AnnoDoc, type AnnoPoint, type AnnoSide, type AnnoEndpoint, type Vec3 } from './annotate';
import {
  createLineage, renameLineage, setLineageColor, deleteLineage, isLineageReadOnly, isPointReadOnly,
  countPointsInLineage, lineageById, LINEAGE_FALLBACK_COLOR, LINEAGE_COLORS, pointLineageColor,
  filterPoints, normalizeFilter, pointMatchesFilter, pointLineages, pointInLineage,
  addLineageToPoint, removeLineageFromPoint, lineageColor, pointLineageColors, type LineageFilter,
} from './lineages';
import type { RingSpec } from '../viewer/group-rings';

interface CardsDoc { version: string; total: number; cards: { id: string; kind: string; front: string; back: string; tags: string[] }[] }

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmt = (v: number) => v.toFixed(2);
const mobile = () => matchMedia('(max-width: 760px)').matches;
const coarse = () => matchMedia('(pointer: coarse)').matches;
const AUTO_SKIN = 0.32;

// 人工標註點配色：每組（含雙側配對）輪流取一色，色環用完再循環
/** 方塊內的英文短名（完整名太長會擠出方塊） */
const PART_SHORT_EN: Record<string, string> = {
  head: 'Head', chestAbdomen: 'Chest', backWaist: 'Back', upperArm: 'Arm', forearm: 'Forearm',
  hand: 'Palm', thigh: 'Thigh', knee: 'Knee', lowerLeg: 'Calf', foot: 'Foot',
};

/** 董氏十二部位 → 站點部位與段內範圍。回傳 null 表示分區未知。 */
const FEN_BLOCKS: Record<string, { part: string; ok?: (v: [number, number, number]) => boolean }> = {
  一一: { part: 'hand', ok: (v) => v[1] < 700 },
  二二: { part: 'hand', ok: (v) => v[1] >= 700 },
  三三: { part: 'forearm' },
  四四: { part: 'upperArm' },
  五五: { part: 'foot', ok: (v) => v[1] < 30 },
  六六: { part: 'foot', ok: (v) => v[1] >= 30 },
  七七: { part: 'lowerLeg' },
  八八: { part: 'thigh' },
  九九: { part: 'head', ok: (v) => Math.abs(v[0]) > 55 },
  十十: { part: 'head', ok: (v) => v[2] >= 0 },
  十一: { part: 'backWaist' },
  十二: { part: 'chestAbdomen' },
  十三: { part: 'knee' },
};

const ANNO_COLORS = ['#d2453b', '#3d8fd6', '#3e9a5e', '#e57a2e', '#6e4bb3', '#1e9aa0', '#b5880f', '#a63c8c'];

// 最小包圍圓（Ritter 近似）：從最遠點對開始，再迭代把超出的點納入，回傳圓心與 mm 半徑
function enclosingCircle(pos: THREE.Vector3[]): { center: THREE.Vector3; radius: number } {
  let a = pos[0], b = pos[0], far = 0;
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
    const d = pos[i].distanceTo(pos[j]);
    if (d > far) { far = d; a = pos[i]; b = pos[j]; }
  }
  const center = a.clone().add(b).multiplyScalar(0.5);
  let radius = far / 2;
  for (let pass = 0; pass < 2; pass++) {
    for (const p of pos) {
      const d = p.distanceTo(center);
      if (d > radius) {
        const n = (d - radius) / 2;
        center.add(p.clone().sub(center).normalize().multiplyScalar(n));
        radius += n;
      }
    }
  }
  return { center, radius };
}

// 分區英文短標（資料欄 region 為完整英文片語，UI 用精簡寫）
const REGION_EN: Record<string, string> = {
  'head and face': 'Head & face',
  'chest and abdomen': 'Chest & abdomen',
  'back': 'Back',
  'upper limb': 'Upper limb',
  'lower limb': 'Lower limb',
};

export function isDark() {
  const th = document.documentElement.dataset.theme;
  return th ? th === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}
export function themeInk() { return isDark() ? '#ece7df' : '#2a2622'; }

async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } ta.remove(); return ok;
  }
}
function flash(btn: HTMLElement, label: string) {
  const old = btn.innerHTML; btn.textContent = label; btn.setAttribute('aria-live', 'polite');
  setTimeout(() => { btn.innerHTML = old; }, 1300);
}

// strings marked data-t / data-t-title / data-t-aria are refreshed on language change
function relabel(root: ParentNode) {
  const s = t() as unknown as Record<string, string>;
  root.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = s[e.dataset.t!]; });
  root.querySelectorAll<HTMLElement>('[data-t-title]').forEach((e) => { e.title = s[e.dataset.tTitle!]; });
  root.querySelectorAll<HTMLElement>('[data-t-aria]').forEach((e) => { e.setAttribute('aria-label', s[e.dataset.tAria!]); });
}

export class Explorer {
  private sel: Point | null = null;
  private hover = -1;
  private isolate: string | null = null;
  private hoverMer: string | null = null;
  private show = { points: true, lines: true, rulers: false };
  private region: string | null = null;
  private autoZoom = true;
  private nearbyRadius = 0; // 0＝關閉；或 0.5/1/2/3 寸
  private nearbySet = new Set<number>();
  private groupSel: string | null = null;
  private rvStats: Stats = loadStats();
  private rvDaily: Daily = loadDaily();
  private rvDeck: string[] = [];
  private rvCodeNames?: Map<string, string>;
  private rvIdx = -1;
  private rvPicked: number | null = null;
  /** 只練某一型（null＝八型混合）。 */
  private rvKind: string | null = null;
  /** 奇穴組名 → 位置句與所屬分區（來源 data/extra-points.json 的 loc 欄；標註卡與複習共用）。 */
  private extraLoc = new Map<string, { loc: string; block: string }>();
  /** 配穴卡難度：auto 依日期三天一循環（易→中→難），或手動鎖一檔。 */
  private raTierMode: 'auto' | 'easy' | 'mid' | 'hard' = 'auto';
  /** 本輪逐題結果，收尾時拿來算成績與錯卡。 */
  private rvRound: { id: string; ok: boolean }[] = [];
  private rxFavs: string[] = loadFavs(); // 收藏的教材方 id（加入序） // 特定穴分組/針方選擇 id（'shu'、'shu:LU'、simple id、'rx:<id>'、'custom:<id>'），null＝未選
  private customRx: CustomRx[] = [];
  /** 穴位卡「見於這些方」是否已展開全部條目。 */
  private rxIdxAll = false;
  private draft: string[] = []; // 自訂組合編輯中穴碼
  private annoDoc: AnnoDoc = emptyDoc();
  /** 已讀入、尚未決定附加或覆寫的匯入檔。 */
  private pendingImport: AnnoDoc | null = null;
  private annoMode: 'off' | 'point' | 'through' | 'ref' | 'lineage' = 'off'; // 標註模式：關閉／單穴／透針／參考點／門派穴
  /** 雙側：落一個點時自動在鏡像側補一點；正中線與參考點不適用。 */
  private annoBilateral = true;
  private annoSel: string | null = null;
  /** 奇穴整組隔離：只顯示這個教材穴碼的所有落點（八邪、十宣、夾脊…）。 */
  private annoGroup: string | null = null;
  /** 奇穴分區篩選：null 為全部，否則只顯示該教材分區（頭頸、胸腹、背、上肢、下肢）。 */
  private annoBlock: string | null = null;
  /** 新中醫針方：目前打開的方與男方／女方側別（男左女右）。 */
  private tcmId: string | null = null;
  private tcmSide: 'L' | 'R' = 'L'; // 正在編輯的單穴 id
  /** 刪除門派需二次確認：記錄已按下第一次 × 的門派 id。 */
  private linArmedFor: string | null = null;
  /** 刪除單穴需二次確認：記錄已按下第一次刪除的穴 id。 */
  private annoDelArmed: string | null = null;
  /** 單穴列表的門派篩選；門派被刪後由 normalizeFilter 回退到 all。 */
  private annoFilter: LineageFilter = 'all';
  /** 重新定位中：值為正在移動的單穴 id；非 null 時畫布點擊改成移動而非落新點。 */
  private annoMoveId: string | null = null;
  /** 批量表格貼上的原文，重繪時保留，避免面板一刷新就清空。 */
  private batchText = '';
  private annoFromText = '';
  private annoToText = '';
  /** 既有 361 穴的 datalist 選項固定不變，快取字串避免每次重繪標註面板時重組。 */
  private atlasDlCache = '';
  private autoSkin = false;
  /** 部位導航：目前看正面還是背面 */
  private partFace: Face = 'front';
  /** 目前選中的部位方塊（部位 id＋單側） */
  private partSel: { id: string; side: PartSide } | null = null;
  /** 該部位隨機抽出的五個穴，點任一個就飛近 */
  private partPick: Point[] = [];
  private ui = $<HTMLElement>('#ui');
  private card!: HTMLElement;
  private panel!: HTMLElement;
  private tooltip = $<HTMLElement>('#tooltip');
  private labels = $<HTMLElement>('#labels');
  private search!: SearchBox;
  private lens = 0;
  private lensTarget = 0;
  private colors: THREE.Color[];

  constructor(private v: Viewer, private atlas: Atlas) {
    this.colors = atlas.points.map((p) => new THREE.Color(MERIDIAN.get(p.meridian)!.color));
    this.build();
    this.bindCanvas();
    this.bindPage();
    onLang(() => this.relang());
    this.relang();
    this.renderAnnos();
    void this.loadBuiltinExtra();
    this.v.afterRender.add(() => this.afterRender());
  }

  /** 內建經外奇穴（教材奇穴）：唯一來源是 data/extra-points.json，origin=builtin 唯讀。
   *  已存在的同名同代號點不重複注入；每次載入以檔案為準，本機被刪也會補回。 */
  private async loadBuiltinExtra() {
    try {
      const r = await fetch(url('data/extra-points.json'));
      if (!r.ok) return;
      const data = await r.json() as {
        dataset?: string; source?: string; note?: string;
        items?: {
          num: number; name: string; code: string; kind: 'one' | 'group'; part: string;
          fen: string; ind: string; page: string; loc?: string; partLabel?: string;
          members: { label: string; side: 'L' | 'R' | 'M'; pos: [number, number, number] }[];
          area?: { shape: 'polygon' | 'band'; pts: [number, number, number][]; width?: number; color?: string };
        }[];
      };
      const items = data.items ?? [];
      if (!items.length) return;
      this.extraLoc.clear();
      for (const it of items) {
        if (!it.loc) continue;
        this.extraLoc.set(it.name, { loc: it.loc, block: blockOfPart(it.part) ?? '' });
      }
      const src = `《針灸學》第十四五版·常用經外奇穴｜${data.source ?? ''}`;
      let lin = this.annoDoc.lineages.find((l) => l.name === '奇穴');
      if (!lin) {
        lin = { id: 'L-ex', name: '奇穴', color: '#8e3fbf', origin: 'builtin', createdAt: Date.now(), updatedAt: Date.now() };
        this.annoDoc.lineages.push(lin);
      }
      const now = Date.now();
      let added = 0;
      for (const it of items) {
        const block = blockOfPart(it.part) ?? '';
        for (const m of it.members) {
          const id = `ep-${it.num}-${m.side}-${m.label}`;
          // 成員名一律帶組名（八邪·第1蹼、夾脊·T5左），搜組名時整組成員一起列出
          const label = m.label.startsWith(it.name) ? m.label : `${it.name}·${m.label}`;
          if (this.annoDoc.points.some((p) => p.id === id)) continue;
          this.annoDoc.points.push({
            id, kind: 'point', name: label, side: m.side, pos: m.pos,
            refs: [], note: it.ind, source: `${src}，第 ${it.page} 頁`,
            hidden: false, origin: 'builtin', grp: it.name, ...(block ? { block } : {}),
            ...(it.code && it.code !== '教材未列' ? { code: it.code } : {}),
            ind: it.ind, lineages: lin ? [lin.id] : [], createdAt: now, updatedAt: now,
          });
          added++;
        }
        if (it.area) {
          const aid = `ep-area-${it.num}`;
          if (!this.annoDoc.areas.some((a) => a.id === aid)) {
            this.annoDoc.areas.push({
              id: aid, kind: 'area', name: it.name, shape: it.area.shape, pts: it.area.pts,
              ...(it.area.width ? { width: it.area.width } : {}),
              ...(it.area.color ? { color: it.area.color } : {}),
              note: it.ind, source: `${src}，第 ${it.page} 頁`, hidden: false,
              origin: 'builtin', createdAt: now, updatedAt: now,
            });
            added++;
          }
        }
      }
      // 舊版注入過的成員名若未帶組名，就地補正（只動內建層）
      for (const it of items) {
        for (const p of this.annoDoc.points) {
          if (p.origin !== 'builtin' || !p.id.startsWith(`ep-${it.num}-`)) continue;
          if (!p.name.startsWith(it.name) && p.grp === it.name) p.name = `${it.name}·${p.name}`;
        }
      }
      if (added) { persistDoc(this.annoDoc); this.renderAnnos(); }
      this.syncTbExtra();
      // 奇穴是複習卡池的一部分，載入後要把到期數一起重算（否則會少算 41 張）
      this.renderReview();
    } catch {
      /* 檔案缺失或離線時靜默略過，不影響 361 穴主功能 */
    }
  }

  // ------------------------------------------------------------------ DOM
  private build() {
    const lang0 = getLang();
    this.customRx = loadCustomRx();
    this.annoDoc = loadDoc();
    const counts = new Map<string, number>();
    for (const p of this.atlas.points) counts.set(p.meridian, (counts.get(p.meridian) || 0) + 1);
    const layerRows = LAYERS.map((l) => `<li><label class="toggle" data-layer="${l.id}"><span class="sw" style="background:${l.color}"></span>` +
      `<span data-t="layer_${l.id}"></span><span class="st"></span><input type="checkbox" ${l.id === 'skin' ? 'checked' : ''}><span class="knob"></span>` +
      `<span class="bar" hidden><span></span></span></label>${l.id === 'skin' ? `<div class="slider"><span data-t="skinOpacity"></span><output>100%</output><input type="range" min="0" max="100" value="100" step="1" data-t-aria="skinOpacity"></div>` : ''}</li>`).join('');
    const merRows = MERIDIANS.map((m) => `<li><button type="button" data-mer="${m.code}" aria-pressed="false"><span class="dot" style="background:${m.color}"></span>` +
      `<span class="mc">${m.code}</span><span class="mn" data-mname="${m.code}"></span><span class="mk">${counts.get(m.code) || 0}</span></button></li>`).join('');
    // 骨度分寸分區（依資料出現順序去重）
    const regionCodes: string[] = [];
    for (const r of this.atlas.rulers.rulers) if (!regionCodes.includes(r.region)) regionCodes.push(r.region);
    const regionRows = regionCodes.map((c) => `<button type="button" class="rbtn" data-region="${esc(c)}" aria-pressed="false"></button>`).join('');
    // 特定穴分組：每穴碼取第一個實例作名稱來源
    const byCode = new Map<string, Point>();
    for (const p of this.atlas.points) if (!byCode.has(p.code)) byCode.set(p.code, p);
    // 穴碼 → 角色（五輸 well..sea 與首尾 first/last 共用同一查詢）
    const roleOf = new Map<string, string>([
      ...SHU_SUBS.flatMap((s) => s.points.map((p) => [p.code, p.role] as const)),
      ...ENDPOINT_GROUP.map((p) => [p.code, p.role] as const),
    ]);
    const detailOf = (codes: string[], withRole = false) => `<ul class="grp-detail" hidden>${codes.map((c) => {
      const role = withRole ? roleOf.get(c) ?? null : null;
      return `<li>${role ? `<span class="role" data-role="${role}"></span>` : ''}<button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button></li>`;
    }).join('')}</ul>`;
    const shuRows = SHU_SUBS.map((s) => {
      const codes = s.points.map((p) => p.code);
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="shu:${s.mer}"><span data-gname="shu:${s.mer}"></span><span class="mk">${codes.length}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="shu:${s.mer}" aria-expanded="false"></button>${detailOf(codes, true)}</li>`;
    }).join('');
    const simpleRows = SIMPLE_GROUPS.map((g) => `<li class="grp-row"><button type="button" class="grp-btn" data-grp="${g.id}">` +
      `<span data-gname="${g.id}"></span><span class="mk">${g.codes.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="${g.id}" aria-expanded="false"></button>${detailOf(g.codes)}</li>`).join('');
    // 首穴、尾穴分成兩個獨立列（各 14 點），明細帶首/尾角色
    const endpointRow = (id: 'firsts' | 'lasts', codes: string[]) => `<li class="grp-row"><button type="button" class="grp-btn" data-grp="${id}">` +
      `<span data-gname="${id}"></span><span class="mk">${codes.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="${id}" aria-expanded="false"></button>${detailOf(codes, true)}</li>`;
    const endpointRows = endpointRow('firsts', FIRST_POINTS.map((p) => p.code)) + endpointRow('lasts', LAST_POINTS.map((p) => p.code));
    const groupSection = `<section class="psec grp-sec"><h3><span data-t="groups"></span></h3><ul class="grp-list">` +
      `<li class="grp-row"><button type="button" class="grp-btn" data-grp="shu"><span data-gname="shu"></span><span class="mk">60</span></button>` +
      `<button type="button" class="grp-exp" data-exp="shu" aria-expanded="false"></button><ul class="grp-subs" hidden>${shuRows}</ul></li>` +
      simpleRows + endpointRows + `</ul></section>`;
    // 針方：四類篩選＋針方清單；含透針的方不列平鋪單穴，改按每對透針列起點穴/終點穴（可點選）
    const rxRows = PRESCRIPTIONS.map((rx) => {
      const hasThrough = (rx.through ?? []).length > 0;
      const pointLis = hasThrough ? '' : rx.points.map((c) =>
        `<li><button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button></li>`).join('');
      const extraLis = (rx.extra ?? []).map((e) =>
        `<li class="rx-extra-row"><button type="button" class="rx-extra-name" data-rx-extra>${esc(e.name)}</button>` +
        `<span class="rx-na" data-t="rxNotInModel"></span>` +
        `<span class="rx-extra-why" hidden data-t="rxExtraWhy"></span></li>`).join('');
      const endBtn = (code: string) =>
        `<button type="button" class="grp-jump" data-code="${code}"><span data-pname="${code}"></span><span class="mk">${code}</span></button>`;
      const throughLis = (rx.through ?? []).map((th) =>
        `<li class="rx-through-pair">` +
        `<span class="rx-through"><span data-pname="${th.from}"></span>（<span data-t="rxFrom"></span>）→ <span data-pname="${th.to}"></span>（<span data-t="rxTo"></span>）</span>` +
        `<ul class="rx-ends">` +
        `<li><span class="rx-end-label" data-t="rxFromPoint"></span>${endBtn(th.from)}</li>` +
        `<li><span class="rx-end-label" data-t="rxToPoint"></span>${endBtn(th.to)}</li>` +
        `</ul></li>`).join('');
      return `<li class="grp-row" data-rxcat="${rx.category}"><button type="button" class="grp-btn" data-grp="rx:${rx.id}">` +
        `<span data-rxname="${rx.id}"></span><span class="mk">${rx.points.length}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="rx:${rx.id}" aria-expanded="false"></button>` +
        `<ul class="grp-detail" hidden>${pointLis}${extraLis}${throughLis}</ul></li>`;
    }).join('');
    const rxCatButtons = RX_CATEGORIES.map((c) =>
      `<button type="button" class="rx-cat" data-rxcat-filter="${c}" aria-pressed="false" data-rxcat-label="${c}"></button>`).join('');
    const rxSection = `<section class="psec rx-sec"><h3><span data-t="rxTitle"></span></h3>` +
      `<p class="rx-atlas"><a class="btn rx-atlas-link" href="dongshi/" target="_blank" rel="noopener" data-t="rxDongshi"></a></p>` +
      `<div class="rx-cats">${rxCatButtons}<button type="button" class="rx-cat" data-rxcat-filter="all" aria-pressed="true" data-t="rxAll"></button></div>` +
      `<ul class="grp-list rx-list">${rxRows}</ul></section>`;
    // 自訂組合：現有針方＋單穴聯集，本機保存；列出已存組合與編輯器
    const pointOptions = this.atlas.codes.map((c) =>
      `<option value="${c.code}">${zhDisplay(c.zh, lang0)}</option>`).join('');
    const customRows = this.customRx.map((rx) =>
      `<li class="grp-row" data-rxcat="custom"><button type="button" class="grp-btn" data-grp="custom:${rx.id}">` +
      `<span data-cname="${rx.id}"></span><span class="mk">${rx.codes.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="custom:${rx.id}" aria-expanded="false"></button>` +
      `<ul class="grp-detail" hidden>${rx.codes.map((c) =>
        `<li><button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button></li>`).join('')}</ul>` +
      `<button type="button" class="rx-del" data-rm-custom="${rx.id}" data-t-aria="customDelete"></button></li>`).join('');
    const rxOptions = PRESCRIPTIONS.map((rx) =>
      `<option value="${rx.id}">${lang0 === 'en' ? rx.name : zhDisplay(rx.name, lang0)}</option>`).join('');
    const customSection = `<section class="psec rx-custom"><h3><span data-t="customTitle"></span></h3>` +
      `<ul class="grp-list custom-list">${customRows || `<li class="rx-na" data-t="customEmptyDraft"></li>`}</ul>` +
      `<div class="builder">` +
      `<label class="b-row"><span data-t="customName"></span><input type="text" class="draft-name" maxlength="20" autocomplete="off"></label>` +
      `<div class="b-row"><select class="draft-rx">${rxOptions}</select>` +
      `<button type="button" class="btn" data-draft-add-rx data-t="customAddRx"></button></div>` +
      `<div class="b-row"><input type="text" class="draft-point" list="draft-point-dl" autocomplete="off" spellcheck="false">` +
      `<datalist id="draft-point-dl">${pointOptions}</datalist>` +
      `<button type="button" class="btn" data-draft-add-point data-t="customAddPoint"></button></div>` +
      `<div class="b-row"><button type="button" class="btn" data-draft-add-current data-t="customAddCurrent"></button>` +
      `<button type="button" class="btn primary" data-draft-save data-t="customSave"></button></div>` +
      `<ul class="draft-list"></ul></div></section>`;
    // 教材針方（V4）：按病分組，方內列主穴／配穴／加減；穴可跳 3D，模型未收者標奇穴碼
    const tbChip = (code: string) =>
      `<li><button type="button" class="grp-jump" data-code="${code}"><span data-pname="${code}"></span><span class="mk">${code}</span></button></li>`;
    // 模型未收的穴：站內奇穴層若已有落點（定喘、太陽、安眠…）就給 data-ex，點擊可跳；沒有則灰字唯讀
    const tbExtra = (e: { name: string; code: string }) =>
      `<li class="rx-extra-row"><button type="button" class="rx-ex-btn" data-ex="${esc(e.code)}" data-exname="${esc(e.name)}">` +
      `<span data-tbt="${esc(e.name)}"></span></button><span class="rx-na">${esc(e.code)}</span></li>`;
    const tbRxRow = (r: TextbookRx, i: number) => {
      const n = r.main.length + r.adjunct.length + r.mainExtra.length + r.adjunctExtra.length;
      const title = r.pattern
        ? `<span data-tbp="${esc(r.pattern)}"></span>`
        : `<span><span data-t="rxTbNoPattern"></span> ${i + 1}</span>`;
      const adj = r.adjunct.length + r.adjunctExtra.length
        ? `<li class="tb-grp"><span class="tb-lbl" data-t="rxTbAdjunct"></span><ul class="tb-chips">` +
          `${r.adjunct.map(tbChip).join('')}${r.adjunctExtra.map(tbExtra).join('')}</ul></li>`
        : '';
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="tb:${r.id}">` +
        `${title}<span class="mk">${n}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="tb:${r.id}" aria-expanded="false"></button>` +
        `<ul class="grp-detail" hidden>` +
        `<li class="tb-grp"><span class="tb-lbl" data-t="rxTbMain"></span><ul class="tb-chips">` +
        `${r.main.map(tbChip).join('')}${r.mainExtra.map(tbExtra).join('')}` +
        `${!r.main.length && !r.mainExtra.length && r.ashiRemoved ? `<li class="rx-na" data-t="rxTbAshi"></li>` : ''}</ul></li>` +
        `${adj}` +
        (r.modify ? `<li class="tb-mod"><span class="tb-lbl" data-t="rxTbModify"></span><span data-modrx="${esc(r.id)}"></span></li>` : '') +
        `<li class="tb-page"><span data-t="rxTbPage"></span> ${esc(r.page)}</li>` +
        `<li class="tb-copy-row"><button type="button" class="btn tb-copy" data-copy-rx="${esc(r.id)}"` +
        ` data-t="rxTbCopy"></button>` +
        `<button type="button" class="btn tb-link" data-link-rx="${esc(r.id)}" data-t="rxTbLink"></button>` +
        `<button type="button" class="btn tb-fav" data-fav-rx="${esc(r.id)}"` +
        ` aria-pressed="${this.rxFavs.includes(r.id)}"` +
        ` data-t="${this.rxFavs.includes(r.id) ? 'rxFavDel' : 'rxFavAdd'}"></button>` +
        `${r.modify ? `<button type="button" class="btn tb-modlight" data-modlight-rx="${esc(r.id)}"` +
          ` aria-pressed="${this.groupSel === `tbmod:${r.id}`}" data-t="rxTbModLight"></button>` : ''}` +
        `</li>` +
        `</ul></li>`;
    };
    // 兼症與其他療法（V4.1）：同一病組的尾巴一列，列 8 條兼症配穴＋療法＋安全提示
    const tbNoteRow = (d: string) => {
      const note = TEXTBOOK_NOTES.find((n) => n.disease === d);
      if (!note) return '';
      const adj = note.adjuncts.map((a) =>
        `<li class="tb-grp"><span class="tb-lbl" data-tba="${esc(a.when)}"></span><ul class="tb-chips">` +
        `${a.codes.map(tbChip).join('')}${a.extra.map(tbExtra).join('')}` +
        `${a.through ? `<li class="rx-na" data-tbt="${esc(a.through)}"></li>` : ''}</ul></li>`).join('');
      const line = (key: string, arr: string[]) => (arr.length
        ? `<li class="tb-note"><span class="tb-lbl" data-t="${key}"></span><span data-tbl="${esc(arr.join('、'))}"></span></li>`
        : '');
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="tbn:${esc(d)}">` +
        `<span data-t="rxTbAdjTitle"></span><span class="mk">${note.adjuncts.length}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="tbn:${esc(d)}" aria-expanded="false"></button>` +
        `<ul class="grp-detail" hidden>${adj}` +
        line('rxTbTherapy', note.therapies) + line('rxTbRehab', note.rehab) + line('rxTbPrevent', note.prevent) +
        (note.safety ? `<li class="tb-note tb-safety"><span class="tb-lbl" data-t="rxTbSafety"></span><span data-tbs="${esc(note.safety)}"></span></li>` : '') +
        (note.note ? `<li class="tb-note"><span class="tb-lbl" data-t="rxTbNoteLabel"></span><span data-tbn="${esc(note.note)}"></span></li>` : '') +
        `<li class="tb-page"><span data-t="rxTbPage"></span> ${esc(note.page)}</li>` +
        `</ul></li>`;
    };
    const tbRows = TEXTBOOK_DISEASES.map((d) => {
      const list = TEXTBOOK_RX.filter((r) => r.disease === d);
      if (!list.length) return '';
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="tb-dis:${esc(d)}">` +
        `<span data-tbd="${esc(d)}"></span><span class="mk">${list.length}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="tb-dis:${esc(d)}" aria-expanded="false"></button>` +
        `<ul class="grp-subs" hidden>${list.map(tbRxRow).join('')}${tbNoteRow(d)}</ul></li>`;
    }).join('');
    // 常用方：只列收藏過的方，跟著方表一起重繪（fav-subs 由 renderFavList 填）
    const tbFavSection = `<li class="grp-row fav-grp" data-fav-grp${this.rxFavs.length ? '' : ' hidden'}>` +
      `<button type="button" class="grp-btn" data-grp="tb-fav"><span data-t="rxFavTitle"></span>` +
      `<span class="mk" data-fav-count>${this.rxFavs.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="tb-fav" aria-expanded="false"></button>` +
      `<ul class="grp-subs fav-subs" hidden data-fav-subs></ul></li>`;
    const tbSection = `<section class="psec rx-tb"><h3><span data-t="rxTbTitle"></span>` +
      `<span class="mk">${TEXTBOOK_RX.length}</span>` +
      `<button type="button" class="btn rx-rand" data-rx-rand data-t="rxRandom"></button></h3>` +
      `<input class="rx-q" type="search" data-q="tb" autocomplete="off">` +
      `<p class="anno-hint" data-t="rxTbHint"></p>` +
      `<ul class="grp-list tb-list">${tbFavSection}${tbRows}</ul></section>`;
    // 網絡科普方（V4 第一批 77 方）：與教材方分層，另列一區；來源類型標在每方上
    const wbSrcOf = (id: string) => WEB_RX_SOURCES.find((x) => x.id === id);
    const wbBadge = (type: 'web' | 'guideline') =>
      `<span class="wb-badge" data-wbk="${type === 'web' ? '网络科普' : '诊疗指南'}"></span>`;
    const wbChip = (p: WebRxPoint) => (p.kind === 'extra'
      ? `<li class="rx-extra-row"><button type="button" class="rx-ex-btn" data-ex="${esc(p.code)}" data-exname="${esc(p.name)}">` +
        `<span data-tbt="${esc(p.name)}"></span></button><span class="rx-na">${esc(p.code)}</span></li>`
      : tbChip(p.code));
    const wbRow = (r: WebRx) => {
      const src = wbSrcOf(r.source);
      const n = r.main.length + r.adjunct.length;
      const title = r.pattern ? `<span data-tbp="${esc(r.pattern)}"></span>` : `<span class="rx-na">—</span>`;
      const adj = r.adjunct.length
        ? `<li class="tb-grp"><span class="tb-lbl" data-t="rxTbAdjunct"></span><ul class="tb-chips">${r.adjunct.map(wbChip).join('')}</ul></li>`
        : '';
      return `<li class="grp-row wb-row"><button type="button" class="grp-btn" data-grp="wb:${r.id}">` +
        `${wbBadge(r.sourceType)}${title}<span class="mk">${n}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="wb:${r.id}" aria-expanded="false"></button>` +
        `<ul class="grp-detail" hidden>` +
        `<li class="tb-grp"><span class="tb-lbl" data-t="rxTbMain"></span><ul class="tb-chips">` +
        `${r.main.map(wbChip).join('')}` +
        `${!r.main.length && r.ashi ? `<li class="rx-na" data-t="rxTbAshi"></li>` : ''}</ul></li>` +
        `${adj}` +
        (r.note ? `<li class="tb-note"><span class="tb-lbl" data-t="rxTbNoteLabel"></span><span data-wby="${esc(r.note)}"></span></li>` : '') +
        `<li class="wb-src">${wbBadge(r.sourceType)}<span data-wbm="${esc(src ? `${src.publisher}｜${src.title}${src.date ? `（${src.date}）` : ''}` : '')}"></span></li>` +
        `</ul></li>`;
    };
    const wbRows = WEB_RX_DISEASES.map((d) => {
      const list = WEB_RX.filter((r) => r.disease === d);
      if (!list.length) return '';
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="wb-dis:${esc(d)}">` +
        `<span data-tbd="${esc(d)}"></span><span class="mk">${list.length}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="wb-dis:${esc(d)}" aria-expanded="false"></button>` +
        `<ul class="grp-subs" hidden>${list.map(wbRow).join('')}</ul></li>`;
    }).join('');
    const wbSection = `<section class="psec rx-wb"><h3><span data-t="rxWbTitle"></span>` +
      `<span class="mk">${WEB_RX.length}</span></h3>` +
      `<p class="anno-hint" data-t="rxWbHint"></p>` +
      `<ul class="grp-list wb-list">${wbRows}</ul></section>`;
    // 教材目錄（V4.2）：章級索引、章節速查、第七章各科病名→紙本頁；有方的病可一鍵跳方組
    const tocChapterRows = TOC_CHAPTERS.map((c) =>
      `<li class="toc-row toc-ch"><span class="toc-part" data-toct="${esc(c.part)}"></span>` +
      `<span class="toc-t" data-toct="${esc(c.title)}"></span><span class="toc-p">${esc(c.page)}</span></li>`).join('');
    const tocGroupRows = TOC_GROUPS.map((g, i) =>
      `<li class="grp-row toc-row"><button type="button" class="grp-btn" data-grp="tocg:${i}">` +
      `<span data-toct="${esc(g.title)}"></span><span class="mk">${g.items.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="tocg:${i}" aria-expanded="false"></button>` +
      `<ul class="grp-detail toc-items" hidden>${g.items.map((it) =>
        `<li class="toc-item">${it.mer
          ? `<button type="button" class="toc-mer" data-tocmer="${esc(it.mer)}"><span data-toct="${esc(it.name)}"></span></button>`
          : `<span class="toc-t" data-toct="${esc(it.name)}"></span>`}` +
        `<span class="toc-p">${esc(it.page)}</span>` +
        `${it.mer ? `<span class="toc-go" data-t="tocGo"></span>` : ''}</li>`).join('')}</ul></li>`).join('');
    const tocSectionRows = TOC_SECTIONS.map((sec, i) =>
      `<li class="grp-row toc-row"><button type="button" class="grp-btn" data-grp="tocs:${i}">` +
      `<span data-toct="${esc(sec.name)}"></span><span class="mk">${esc(sec.page)}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="tocs:${i}" aria-expanded="false"></button>` +
      `<ul class="grp-detail toc-items" hidden>${sec.diseases.length
        ? sec.diseases.map((d) =>
          `<li class="toc-item">${d.jump
            ? `<button type="button" class="toc-dis" data-tocdis="${esc(d.name)}"><span data-toct="${esc(d.name)}"></span></button>`
            : `<span class="toc-t" data-toct="${esc(d.name)}"></span>`}` +
          `<span class="toc-p">${esc(d.page)}</span>` +
          `${d.jump ? `<span class="toc-go" data-t="tocGo"></span>` : ''}` +
          `${d.extra ? `<span class="toc-x" data-toct="${esc(d.extra)}"></span>` : ''}</li>`).join('')
        : `<li class="rx-na" data-t="tocNoList"></li>`}</ul></li>`).join('');
    const tocSection = `<section class="psec rx-toc"><h3><span data-t="tocTitle"></span>` +
      `<span class="mk">${TOC_CHAPTERS.length}</span></h3>` +
      `<input class="rx-q" type="search" data-q="toc" autocomplete="off">` +
      `<p class="anno-hint" data-t="tocHint"></p>` +
      `<ul class="grp-list toc-list"><li class="toc-head" data-t="tocChapters"></li>${tocChapterRows}` +
      `${tocGroupRows}${tocSectionRows}</ul></section>`;
    // 倪師針方（V5）：病症條件為分組，方內列取穴分支與出處；只有摘記，沒有加減層
    const niChip = (code: string) =>
      `<li><button type="button" class="grp-jump" data-code="${code}"><span data-pname="${code}"></span><span class="mk">${code}</span></button></li>`;
    const niRow = (r: NiFormula) => {
      const n = niCodes(r).length + r.extra.length;
      return `<li class="grp-row"><button type="button" class="grp-btn" data-grp="ni:${r.id}">` +
        `<span data-nicond="${esc(r.condition)}"></span><span class="mk">${n}</span></button>` +
        `<button type="button" class="grp-exp" data-exp="ni:${r.id}" aria-expanded="false"></button>` +
        `<ul class="grp-detail" hidden>` +
        r.branches.map((b) =>
          `<li class="tb-grp"><span class="tb-lbl">${b.when ? `<span data-niwhen="${esc(b.when)}"></span>` : `<span data-t="niMain"></span>`}</span>` +
          `<ul class="tb-chips">${b.codes.map(niChip).join('')}` +
          `${b === r.branches[r.branches.length - 1] && r.extra.length
            ? r.extra.map((e) => `<li class="rx-extra-row"><span class="rx-ex-off" title="${esc(t().niNoPos)}">${esc(zhDisplay(e.name, getLang()))}</span></li>`).join('')
            : ''}</ul></li>`).join('') +
        (r.note ? `<li class="tb-note"><span class="tb-lbl" data-t="niNote"></span><span data-ninote="${esc(r.note)}"></span></li>` : '') +
        `<li class="tb-page"><span data-t="niRef"></span> ${esc(r.ref)} · <span data-t="rxTbPage"></span> ${esc(r.page)}</li>` +
        `<li class="tb-copy-row">` +
        `<button type="button" class="btn tb-copy" data-copy-rx="${esc(r.id)}" data-t="niCopy"></button>` +
        `<button type="button" class="btn tb-link" data-link-rx="${esc(r.id)}" data-t="rxTbLink"></button>` +
        `<button type="button" class="btn tb-fav" data-fav-rx="${esc(r.id)}" aria-pressed="${this.rxFavs.includes(r.id)}"` +
        ` data-t="${this.rxFavs.includes(r.id) ? 'rxFavDel' : 'rxFavAdd'}"></button></li>` +
        `</ul></li>`;
    };
    const niGroups = [...new Set(NI_FORMULAS.map((r) => r.section))];
    const niRows = niGroups.map((sec) =>
      `<li class="grp-row"><button type="button" class="grp-btn" data-grp="ni-sec:${esc(sec)}">` +
      `<span data-nisec="${esc(sec)}"></span><span class="mk">${NI_FORMULAS.filter((r) => r.section === sec).length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="ni-sec:${esc(sec)}" aria-expanded="false"></button>` +
      `<ul class="grp-subs" hidden>${NI_FORMULAS.filter((r) => r.section === sec).map(niRow).join('')}</ul></li>`).join('');
    const niSection = `<section class="psec ni-sec"><h3><span data-t="niTitle"></span>` +
      `<span class="mk">${NI_FORMULAS.length}</span></h3>` +
      `<input class="rx-q" type="search" data-q="ni" autocomplete="off">` +
      `<p class="anno-hint" data-t="niHint"></p>` +
      `<ul class="grp-list ni-list">${niRows}</ul></section>`;
    // 新中醫針方：站主口述的私版方，一條一列，點了隔離取穴並畫透針
    // 私有針方不上公開站：沒有資料就整節不生成，免得留一個空殼引人去點
    const tcmSection = TCM_RX.length === 0 ? '' : `<section class="psec tcm-sec"><h3><span data-t="tcmTitle"></span>` +
      `<span class="mk">${TCM_RX.length}</span></h3>` +
      `<p class="anno-hint" data-t="tcmHint"></p>` +
      `<ul class="grp-list tcm-list">${TCM_RX.map((r) =>
        `<li class="grp-row"><button type="button" class="grp-btn" data-grp="tcm:${esc(r.id)}" data-tcm="${esc(r.id)}">` +
        `<span>${esc(r.name)}</span><span class="mk">${esc(r.school)}</span></button></li>`).join('')}</ul>` +
      `<div class="tcm-card" data-tcm-card hidden></div></section>`;
    // 人工標註：V1-2 先做「點表面落一個標記」的最小閉環，清單與編輯留到下一段
    // 複習：每日十題，箱式間隔排程（1/3/5/7/14/28 天），統計存本機
    const reviewSection = `<section class="psec review-sec"><h3><span data-t="rvTitle"></span>` +
      `<span class="mk" data-rv-due>0</span></h3>` +
      `<p class="anno-hint" data-t="rvHint"></p>` +
      `<div class="b-row rv-btns">` +
      `<button type="button" class="btn" data-rv-start data-t="rvStart"></button>` +
      `<button type="button" class="btn" data-rv-export data-t="rvExport"></button>` +
      `<button type="button" class="btn" data-rv-export-json data-t="rvExportJson"></button></div>` +
      `<div class="b-row rv-kinds" data-rv-kinds></div>` +
      `<div class="b-row rv-tier" data-rv-tier></div>` +
      `<p class="rv-today" data-rv-today></p>` +
      `<div class="rv-types" data-rv-types></div>` +
      `<div class="rv-box" data-rv-box hidden></div>` +
      `<div class="rv-lists">` +
      `<div class="rv-list" data-rv-weak-box hidden><p class="rv-lt"><span data-t="rvWeak"></span>` +
      `<span class="mk" data-rv-weak-n>0</span>` +
      `<button type="button" class="btn rv-prac" data-rv-prac="weak" data-t="rvPractice"></button></p>` +
      `<ul class="rv-chips" data-rv-weak></ul></div>` +
      `<div class="rv-list" data-rv-last-box hidden><p class="rv-lt"><span data-t="rvLastWrong"></span>` +
      `<span class="mk" data-rv-last-n>0</span>` +
      `<button type="button" class="btn rv-prac" data-rv-prac="last" data-t="rvPractice"></button></p>` +
      `<ul class="rv-chips" data-rv-last></ul></div></div></section>`;
    const navSection = `<section class="psec nav-sec"><h3><span data-t="navTitle"></span><span class="mk" data-part-cur></span></h3>` +
      `<div class="face-row"><button type="button" class="rbtn" data-face="front" aria-pressed="true" data-t="navFront"></button>` +
      `<button type="button" class="rbtn" data-face="back" aria-pressed="false" data-t="navBack"></button>` +
      `<button type="button" class="btn part-align" data-part-align data-t="navAlign"></button></div>` +
      `<div class="part-fig" data-part-fig></div>` +
      `<p class="anno-hint" data-t="navHint"></p>` +
      `<ul class="part-list" data-part-list></ul></section>`;
    const annoSection = `<section class="psec anno-sec"><h3><span data-t="annoTitle"></span>` +
      `<span class="mk" data-anno-count>0</span></h3>` +
      `<p class="anno-lbl" data-t="annoAdd"></p>` +
      `<div class="b-row anno-add-row">` +
      `<select data-anno-kind aria-label="Add annotation kind">` +
      `<option value="point" data-t="annoModePoint"></option>` +
      `<option value="ref" data-t="annoModeRef"></option>` +
      `<option value="lineage" data-t="annoModeLineage"></option>` +
      `<option value="through" data-t="annoModeThrough"></option></select>` +
      `<button type="button" class="btn anno-mode-btn" data-anno-start aria-pressed="false" data-t="annoStart"></button></div>` +
      `<label class="toggle anno-bi"><input type="checkbox" data-anno-bilateral${this.annoBilateral ? ' checked' : ''}><span data-t="annoBilateral"></span><span class="knob"></span></label>` +
      `<p class="anno-hint" data-anno-hint></p><p class="anno-msg" data-anno-msg hidden></p>` +
      `<div class="anno-body" data-anno-body></div></section>`;
    this.ui.innerHTML = `
      <aside class="panel" id="panel" aria-label="Controls">
        <div class="panel-head"><b data-t="controls"></b><button type="button" class="icon-btn" data-close-panel data-t-aria="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        ${navSection}
        ${annoSection}
        ${rxSection}
        ${tbSection}
        ${wbSection}
        ${tocSection}
        ${niSection}
        ${tcmSection}
        ${customSection}
        ${reviewSection}
        ${groupSection}
        <section class="psec"><h3><span data-t="meridians"></span><button type="button" data-showall hidden data-t="showAll"></button></h3><ul class="mlist">${merRows}</ul></section>
        <section class="psec"><h3><span data-t="layers"></span></h3><ul class="toggles">${layerRows}</ul></section>
        <section class="psec"><h3><span data-t="overlays"></span></h3><ul class="toggles">
          <li><label class="toggle" data-ov="points"><span class="sw" style="background:conic-gradient(${MERIDIANS.map((m, i) => `${m.color} ${i * 25.7}deg ${(i + 1) * 25.7}deg`).join(',')});border-radius:50%"></span><span data-t="points"></span><span class="st"></span><input type="checkbox" checked><span class="knob"></span></label></li>
          <li><label class="toggle" data-ov="lines"><span class="sw" style="background:linear-gradient(90deg,#d9648a,#3d8fd6,#1e9aa0);height:3px;border-radius:2px;box-shadow:none"></span><span data-t="lines"></span><span class="st"></span><input type="checkbox" checked><span class="knob"></span></label></li>
          <li><label class="toggle" data-ov="rulers"><span class="sw" style="background:repeating-linear-gradient(90deg,var(--ink) 0 3px,transparent 3px 5px);height:2px;box-shadow:none;border-radius:0"></span><span data-t="rulers"></span><span class="st"></span><input type="checkbox"><span class="knob"></span></label></li>
          <li class="rwrap" hidden>
            <div class="rbtns" role="group">
              <button type="button" class="rbtn" data-region="" aria-pressed="true" data-t="regionAll"></button>
              ${regionRows}
            </div>
            <label class="toggle azwrap"><input type="checkbox" class="az" checked><span data-t="autoZoom"></span></label>
          </li>
        </ul></section>
      </aside>
      <section class="card" id="card" aria-live="polite" hidden></section>
      <nav class="views" aria-label="Views">
        ${(['front', 'back', 'left', 'right'] as View[]).map((k) => `<button type="button" data-view="${k}" ${k === 'left' ? 'data-t-title="leftTitle"' : k === 'right' ? 'data-t-title="rightTitle"' : ''}><span class="lbl" data-t="${k}"></span><span class="short" aria-hidden="true">${k[0].toUpperCase()}</span></button>`).join('')}
        <span class="sep" aria-hidden="true"></span>
        <button type="button" data-view="home" data-t-title="reset" data-t-aria="reset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.8h3.8"/></svg></button>
      </nav>
      <button type="button" class="fab" aria-controls="panel" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg><span data-t="controls"></span></button>
      <p class="hint"><span data-hint></span></p>
      <svg class="axes" viewBox="-28 -28 56 56" aria-hidden="true"></svg>
      <p class="credit"><a href="#license">Body: Z-Anatomy · CC BY-SA 4.0</a></p>`;
    this.panel = $('#panel', this.ui);
    this.card = $('#card', this.ui);
    // 針方篩選：輸入即過濾（教材方與倪方各一個框，事件掛在整個面板上）
    this.panel.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.dataset.q === 'toc') this.filterToc(el.value);
      else if (el.matches('[data-q]')) this.filterFormulas(el.dataset.q as 'tb' | 'ni', el.value);
    });
    // 複習：開始、作答、下一題、結束、匯出
    this.panel.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      const tcmRow = el.closest<HTMLElement>('[data-tcm]');
      if (tcmRow) { this.selectTcmRx(tcmRow.dataset.tcm!); return; }
      const tcmSide = el.closest<HTMLElement>('[data-tcm-side]');
      if (tcmSide && this.tcmId) { this.selectTcmRx(this.tcmId, tcmSide.dataset.tcmSide as 'L' | 'R'); return; }
      const blk = el.closest<HTMLElement>('[data-anno-block]');
      if (blk) {
        const k = blk.dataset.annoBlock || null;
        this.annoBlock = this.annoBlock === k ? null : k;
        this.annoGroup = null; this.annoSel = null;
        this.renderAnnos();
        if (this.annoBlock) this.frameExtraBlock(this.annoBlock); // 切到某區就把它框進視野
        return;
      }
      const tierBtn = el.closest<HTMLElement>('[data-rv-tier-set]');
      if (tierBtn) {
        this.raTierMode = tierBtn.dataset.rvTierSet as 'auto' | 'easy' | 'mid' | 'hard';
        this.renderRvTier();
        return;
      }
      const kindBtn = el.closest<HTMLElement>('[data-rv-kind]');
      if (kindBtn) {
        const k = kindBtn.dataset.rvKind || '';
        this.rvKind = k && k !== this.rvKind ? k : null;
        this.renderRvKinds();
        return;
      }
      if (el.closest('[data-rv-start]')) { this.startRv(); return; }
      const chip = el.closest<HTMLElement>('[data-rv-card]');
      if (chip) { this.rvJump(chip.dataset.rvCard!); return; }
      const prac = el.closest<HTMLElement>('[data-rv-prac]');
      if (prac) { this.startRv(prac.dataset.rvPrac === 'weak' ? 'weak' : 'last'); return; }
      if (el.closest('[data-rv-export]')) { void this.exportRv(); return; }
      if (el.closest('[data-rv-export-json]')) { void this.exportCardsJson(); return; }
      const ans = el.closest<HTMLElement>('[data-rv-ans]');
      if (ans) { this.answerRv(+ans.dataset.rvAns!); return; }
      if (el.closest('[data-rv-next]')) { this.rvIdx++; this.rvPicked = null; this.renderRvQuestion(); return; }
      if (el.closest('[data-rv-quit]')) { this.rvIdx = -1; this.rvPicked = null; this.renderReview(); }
    });
    this.syncTbExtra();

    this.search = new SearchBox(this.atlas, (c) => {
      const keepSide = this.sel && this.sel.code === c.code ? this.sel.side : null;
      const id = c.ids.find((x) => keepSide && x.endsWith(`_${keepSide}`)) || c.ids.find((x) => x.endsWith('_L')) || c.ids[0];
      this.select(this.atlas.byId.get(id)!, true);
    }, (rxId) => this.openRxTab(rxId), () => this.customRx.map((r) => ({ id: r.id, name: r.name })),
      () => this.annoDoc.points.filter((p) => p.tag === 'ref').map((p) => ({ id: p.id, name: p.name })),
      (id) => this.pickAnno(id),
      () => this.annoDoc.points
        .filter((p) => p.tag !== 'ref')
        .map((p) => ({
          id: p.id, name: p.name, ...(p.code ? { code: p.code } : {}),
          ...(pointLineages(p).length ? { lineageName: pointLineages(p).map((x) => lineageById(this.annoDoc, x)?.name ?? '').filter(Boolean).join('、') } : {}),
        })),
      (id) => this.pickAnno(id),
      (code) => this.showExtraGroup(code));
    $('#search-slot').append(this.search.el);

    // meridian list
    const mlist = $('.mlist', this.panel);
    mlist.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button[data-mer]') as HTMLElement | null; if (!b) return;
      const m = b.dataset.mer!;
      this.isolate = this.isolate === m ? null : m;
      this.groupSel = null;
      if (this.isolate && this.sel && this.sel.meridian !== this.isolate) this.select(null);
      this.refresh();
    });
    mlist.addEventListener('pointerover', (e) => {
      const b = (e.target as HTMLElement).closest('button[data-mer]') as HTMLElement | null;
      const m = b?.dataset.mer || null; if (m !== this.hoverMer) { this.hoverMer = m; this.refresh(); }
    });
    mlist.addEventListener('pointerleave', () => { this.hoverMer = null; this.refresh(); });
    mlist.addEventListener('focusin', (e) => { const b = (e.target as HTMLElement).closest('button[data-mer]') as HTMLElement | null; this.hoverMer = b?.dataset.mer || null; this.refresh(); });
    mlist.addEventListener('focusout', () => { this.hoverMer = null; this.refresh(); });
    $('[data-showall]', this.panel).addEventListener('click', () => {
      this.isolate = null;
      if (this.annoGroup || this.annoBlock) { this.annoGroup = null; this.annoBlock = null; this.renderAnnos(); }
      this.refresh();
    });
    $('.nav-sec', this.panel).addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const fb = t.closest('button[data-face]') as HTMLElement | null;
      if (fb) { this.partFace = fb.dataset.face as Face; this.renderPartFig(); this.renderPartList(); return; }
      if (t.closest('[data-part-align]')) { this.alignView(); return; }
      const blk = t.closest('.pblk') as HTMLElement | null;
      if (blk) { this.pickPart(blk.dataset.partId!, blk.dataset.partSide as PartSide); return; }
      const pt = t.closest('button[data-part-point]') as HTMLElement | null;
      if (pt) { const p = this.atlas.byId.get(pt.dataset.partPoint!); if (p) this.select(p, true); }
    });
    this.renderPartFig();

    // 特定穴分組與針方：點選隔離高亮＋聚焦，展開按鈕切換明細
    const onGroupClick = (e: MouseEvent) => {
      // 明細穴名可點選：select 該點、飛到特寫並跳出穴位查詢卡
      const jb = (e.target as HTMLElement).closest('.grp-jump') as HTMLElement | null;
      if (jb) {
        const code = jb.dataset.code!;
        const p = this.atlas.byId.get(`${code}_L`) || this.atlas.byId.get(`${code}_M`) || this.atlas.byId.get(`${code}_R`);
        if (p) this.select(p, true);
        return;
      }
      // 收藏／取消收藏本方：星號切換＋常用方清單即時重填
      const fv = (e.target as HTMLElement).closest('[data-fav-rx]') as HTMLElement | null;
      if (fv) {
        const id = fv.dataset.favRx!;
        this.rxFavs = toggleFav(this.rxFavs, id);
        persistFavs(this.rxFavs);
        this.panel.querySelectorAll<HTMLElement>('[data-fav-rx]').forEach((b) => {
          const on = this.rxFavs.includes(b.dataset.favRx!);
          b.setAttribute('aria-pressed', String(on));
          b.dataset.t = on ? 'rxFavDel' : 'rxFavAdd';
        });
        relabel(this.ui);
        this.renderFavList();
        return;
      }
      // 常用方清單：點列跳到該方（面板展開到該方並聚焦）
      const fo = (e.target as HTMLElement).closest('[data-fav-open]') as HTMLElement | null;
      if (fo) { this.openRxTab(fo.dataset.favOpen!); return; }
      // 連加減穴一起亮：主穴＋配穴＋加減穴一起隔離顯示（再按一次回原方）
      const ml = (e.target as HTMLElement).closest('[data-modlight-rx]') as HTMLElement | null;
      if (ml) {
        const id = ml.dataset.modlightRx!;
        const on = this.groupSel !== `tbmod:${id}`;
        this.panel.querySelectorAll<HTMLElement>('[data-modlight-rx]').forEach((b) =>
          b.setAttribute('aria-pressed', String(on && b.dataset.modlightRx === id)));
        this.openRx(on ? `tbmod:${id}` : `tb:${id}`);
        return;
      }
      // 複製本方向：整方轉純文字丟剪貼簿，方便貼給同門
      const cp = (e.target as HTMLElement).closest('[data-copy-rx]') as HTMLElement | null;
      if (cp) { this.copyRxText(cp); return; }
      // 複製連結：只給網址，對方點開就落在同一方、同一種亮法
      const lk = (e.target as HTMLElement).closest('[data-link-rx]') as HTMLElement | null;
      if (lk) { this.copyRxLink(lk); return; }
      // 加減句裡的穴名標籤：與明細穴名同一路徑（選穴＋特寫＋穴位卡）
      const mb = (e.target as HTMLElement).closest('[data-mod-code]') as HTMLElement | null;
      if (mb) {
        const code = mb.dataset.modCode!;
        const p = this.atlas.byId.get(`${code}_L`) || this.atlas.byId.get(`${code}_M`) || this.atlas.byId.get(`${code}_R`);
        if (p) this.select(p, true);
        return;
      }
      const miss = (e.target as HTMLElement).closest('[data-rx-extra]') as HTMLElement | null;
      if (miss) {
        const why = miss.parentElement?.querySelector('.rx-extra-why') as HTMLElement | null;
        if (why) why.hidden = !why.hidden;
        return;
      }
      const exp = (e.target as HTMLElement).closest('[data-exp]') as HTMLElement | null;
      if (exp) {
        const panel = exp.parentElement!;
        const ul = panel.querySelector(':scope > ul') as HTMLElement;
        const open = ul.hidden;
        ul.hidden = !open; exp.setAttribute('aria-expanded', String(open));
        return;
      }
      const btn = (e.target as HTMLElement).closest('[data-grp]') as HTMLElement | null;
      if (!btn) return;
      const id = btn.dataset.grp!;
      if (this.groupSel === id) this.groupSel = null;           // 再點一次解除
      else {
        this.groupSel = id;
        this.isolate = null;
        if (this.nearbyRadius) {                               // 與鄰近模式互斥
          this.nearbyRadius = 0;
          const sel = $<HTMLSelectElement>('select[data-nearby]', this.card);
          if (sel) sel.value = '0';
        }
      }
      this.refresh();
      if (this.groupSel) {
        const codes = new Set(this.selectionCodes(this.groupSel));
        const idx = this.atlas.points.map((p, i) => (codes.has(p.code) ? i : -1)).filter((i) => i >= 0);
        this.v.focusIndices(idx);
        this.syncFaceFromCodes([...codes]);
        // 點方也把位址換成該方，方便直接複製網址列；點的是分組就把方位址收回
        if (!this.syncRxHash(this.groupSel) && /^#rx=/.test(location.hash)) {
          history.replaceState(null, '', `${location.pathname}${location.search}`);
        }
      } else if (/^#rx=/.test(location.hash)) {
        history.replaceState(null, '', `${location.pathname}${location.search}`); // 取消選擇就收回位址
      }
    };
    this.panel.querySelectorAll<HTMLElement>('.grp-list').forEach((l) => l.addEventListener('click', onGroupClick));
    // 抽一方：從有穴位的方裡隨機挑一支（避開當前這支），複習時不必自己翻
    $('.rx-rand', this.panel).addEventListener('click', () => {
      const pool = TEXTBOOK_RX.filter((r) => r.main.length || r.mainExtra.length)
        .filter((r) => this.groupSel !== `tb:${r.id}` && this.groupSel !== `tbmod:${r.id}`);
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.openRxTab(`tb:${pick.id}`);
    });
    // 針方類別篩選：all 或單一類別，切換列顯示與按鈕 pressed
    $('.rx-cats', this.panel).addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-rxcat-filter]') as HTMLElement | null;
      if (!b) return;
      const filter = b.dataset.rxcatFilter!;
      this.panel.querySelectorAll<HTMLElement>('.rx-cat').forEach((x) =>
        x.setAttribute('aria-pressed', String(x === b)));
      this.panel.querySelectorAll<HTMLElement>('.rx-list .grp-row').forEach((row) => {
        row.hidden = filter !== 'all' && row.dataset.rxcat !== filter;
      });
    });

    // 教材目錄：點經名→隔離該經；點病名→開該病的教材方組
    $('.rx-toc', this.panel).addEventListener('click', (e) => {
      const mer = (e.target as HTMLElement).closest('[data-tocmer]') as HTMLElement | null;
      if (mer) {
        const code = mer.dataset.tocmer!;
        const btn = this.panel.querySelector<HTMLElement>(`.mlist button[data-mer="${code}"]`);
        btn?.click();
        return;
      }
      const dis = (e.target as HTMLElement).closest('[data-tocdis]') as HTMLElement | null;
      if (!dis) return;
      const d = dis.dataset.tocdis!;
      this.groupSel = `tb-dis:${d}`;
      this.isolate = null;
      this.refresh();
      const row = this.panel.querySelector<HTMLElement>(`[data-grp="tb-dis:${d}"]`)?.closest('li');
      const ul = row?.querySelector<HTMLElement>(':scope > ul');
      if (row && ul) {
        ul.hidden = false;
        row.querySelector('.grp-exp')?.setAttribute('aria-expanded', 'true');
        row.scrollIntoView({ block: 'center' });
      }
    });
    // 教材針方的奇穴：站內奇穴層有落點就跳過去（取左側），沒有就當唯讀文字
    $('.rx-tb', this.panel).addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('[data-ex]') as HTMLElement | null;
      if (!btn) return;
      const code = btn.dataset.ex!;
      const nm = btn.dataset.exname ?? '';
      let cands = this.annoDoc.points.filter((p) => p.code === code);
      if (!cands.length && nm) {
        const f = foldZh(nm);
        cands = this.annoDoc.points.filter((p) => foldZh(p.name).includes(f));   // 奇穴名資料為繁體，比對前折疊
      }
      if (!cands.length) return;
      const pick = cands.find((p) => p.side === 'L') ?? cands[0];
      this.pickAnno(pick.id);
    });
    // 自訂組合：刪除已存組合
    $('.custom-list', this.panel).addEventListener('click', (e) => {
      const del = (e.target as HTMLElement).closest('[data-rm-custom]') as HTMLElement | null;
      if (!del) return;
      e.stopPropagation();
      const id = del.dataset.rmCustom!;
      this.customRx = this.customRx.filter((r) => r.id !== id);
      persistCustomRx(this.customRx);
      if (this.groupSel === `custom:${id}`) this.groupSel = null;
      this.renderCustomRows();
      this.refresh();
    });
    // 自訂組合編輯器
    $('.draft-rx', this.panel).addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value;
      this.addDraftCodes(rxPoints(id));
    });
    $('[data-draft-add-rx]', this.panel).addEventListener('click', () => {
      const sel = $('.draft-rx', this.panel) as HTMLSelectElement;
      this.addDraftCodes(rxPoints(sel.value));
    });
    $('[data-draft-add-point]', this.panel).addEventListener('click', () => this.addDraftFromInput());
    $('.draft-point', this.panel).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.addDraftFromInput(); }
    });
    $('[data-draft-add-current]', this.panel).addEventListener('click', () => {
      if (this.sel) this.addDraftCodes([this.sel.code]);
    });
    $('[data-draft-save]', this.panel).addEventListener('click', () => this.saveCustom());
    $('.draft-list', this.panel).addEventListener('click', (e) => {
      const rm = (e.target as HTMLElement).closest('[data-draft-rm]') as HTMLElement | null;
      if (!rm) return;
      this.draft = this.draft.filter((_, i) => i !== +rm.dataset.draftRm!);
      this.renderDraft();
    });

    // 人工標註：模式切換、清單、編輯卡與透針（事件委派，容忍面板重繪）
    this.bindAnno();

    // layers
    this.panel.querySelectorAll<HTMLElement>('[data-layer]').forEach((lab) => {
      const id = lab.dataset.layer as LayerId;
      const box = $<HTMLInputElement>('input', lab);
      box.addEventListener('change', () => this.setLayer(id, box.checked));
    });
    const range = $<HTMLInputElement>('.slider input', this.panel);
    range.addEventListener('input', () => { this.autoSkin = false; this.setSkinOpacity(+range.value / 100); });
    this.v.body.onProgress = (id, f, state) => {
      const lab = $(`[data-layer="${id}"]`, this.panel); if (!lab) return;
      const bar = $('.bar', lab), st = $('.st', lab);
      bar.hidden = state !== 'loading';
      ($('span', bar) as HTMLElement).style.width = `${Math.round(f * 100)}%`;
      st.textContent = state === 'loading' ? t().layerBusy(Math.round(f * 100)) : state === 'error' ? t().failed : '';
      if (state === 'error') ($('input', lab) as HTMLInputElement).checked = false;
      lab.setAttribute('aria-busy', String(state === 'loading'));
    };
    // overlays
    this.panel.querySelectorAll<HTMLElement>('[data-ov]').forEach((lab) => {
      const k = lab.dataset.ov as 'points' | 'lines' | 'rulers';
      const box = $<HTMLInputElement>('input', lab);
      box.addEventListener('change', () => { this.show[k] = box.checked; this.refresh(); });
    });

    // 骨度分寸分區按鈕
    this.panel.querySelectorAll<HTMLButtonElement>('.rbtn').forEach((b) => b.addEventListener('click', () => {
      this.region = b.dataset.region || null;
      if (!this.show.rulers) {
        this.show.rulers = true;
        $<HTMLInputElement>('[data-ov="rulers"] input', this.panel).checked = true;
      }
      this.applyRegion();
      this.refresh();
    }));
    $<HTMLInputElement>('.az', this.panel).addEventListener('change', (e) => {
      this.autoZoom = (e.target as HTMLInputElement).checked;
    });

    // views
    this.ui.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.addEventListener('click', () => {
      this.v.setView(b.dataset.view as View);
    }));
    // mobile panel
    const fab = $<HTMLButtonElement>('.fab', this.ui);
    const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.hidden = true; this.ui.append(scrim);
    const setPanel = (open: boolean) => { this.panel.classList.toggle('open', open); fab.setAttribute('aria-expanded', String(open)); scrim.hidden = !open; };
    fab.addEventListener('click', () => setPanel(!this.panel.classList.contains('open')));
    scrim.addEventListener('click', () => setPanel(false));
    $('[data-close-panel]', this.panel).addEventListener('click', () => setPanel(false));
    this.card.addEventListener('click', (e) => this.cardClick(e));
    this.card.addEventListener('change', (e) => {
      const sel = (e.target as HTMLElement).closest('select[data-nearby]') as HTMLSelectElement | null;
      if (!sel || !this.sel) return;
      this.nearbyRadius = +sel.value;
      if (this.nearbyRadius) this.groupSel = null;
      this.refresh();
      this.renderCard(); // 重繪數量與名單（下拉已完成選擇，重繪安全）
    });
  }

  private relang() {
    this.renderTcmCard();
    const lang: Lang = getLang();
    // 星號按鈕文案隨收藏狀態（data-t 先對齊，relabel 才會填對字）
    this.panel.querySelectorAll<HTMLElement>('[data-fav-rx]').forEach((e) => {
      e.dataset.t = e.getAttribute('aria-pressed') === 'true' ? 'rxFavDel' : 'rxFavAdd';
    });
    relabel(this.ui);
    this.panel.querySelectorAll<HTMLElement>('[data-mname]').forEach((e) => { e.textContent = meridianName(e.dataset.mname!, lang); });
    $('[data-hint]', this.ui).textContent = coarse() ? t().hintTouch : t().hint;
    this.search.relabel();
    document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    const tb = $('#theme-btn'); tb.title = t().theme; tb.setAttribute('aria-label', t().theme);
    if (this.sel) this.renderCard();
    this.relabelRegions();
    this.fillGroupNames();
    this.buildRulerLabels();
    this.renderAnnos();
    this.renderPartFig();
    this.renderPartList();
    this.renderFavList();
    this.renderReview();
  }

  /** 特定穴分組名、角色標籤與明細穴名依語言填入。 */
  private fillGroupNames() {
    const lang = getLang(); const s = t();
    this.panel.querySelectorAll<HTMLElement>('[data-gname]').forEach((e) => {
      const key = e.dataset.gname!;
      if (key === 'shu') { e.textContent = s.group_shu; return; }
      if (key.startsWith('shu:')) {
        const mer = key.slice(4);
        if (lang === 'en') e.textContent = `${s.group_shu} · ${meridianName(mer, lang)}`;
        else e.textContent = `${s.group_shu}-${zhDisplay(MER_ZH_SHORT[mer], lang)}`;
        return;
      }
      e.textContent = (s as unknown as Record<string, string>)[`group_${key}`];
    });
    // 下拉選單的選項文字是建立時就固定的，切換語言要就地重填（否則繁中會留簡體針方名）
    this.panel.querySelectorAll<HTMLOptionElement>('select.draft-rx option').forEach((o) => {
      const rx = PRESCRIPTIONS.find((p) => p.id === o.value);
      o.textContent = rx ? (lang === 'en' ? rx.name : zhDisplay(rx.name, lang)) : o.value;
    });
    this.panel.querySelectorAll<HTMLOptionElement>('#draft-point-dl option').forEach((o) => {
      o.textContent = this.codeName(o.value);
    });
    // 針方名與類別篩選標籤
    this.panel.querySelectorAll<HTMLElement>('[data-rxname]').forEach((e) => {
      const rx = PRESCRIPTIONS.find((p) => p.id === e.dataset.rxname);
      e.textContent = rx ? (lang === 'en' ? rx.name : zhDisplay(rx.name, lang)) : '';
    });
    // 倪師針方：病症、分組名、分支條件、課堂說明（資料存簡體，這裡統一轉顯示語言）
    this.panel.querySelectorAll<HTMLElement>('[data-nicond]').forEach((e) => { e.textContent = zhDisplay(e.dataset.nicond!, lang); });
    this.panel.querySelectorAll<HTMLElement>('[data-nisec]').forEach((e) => { e.textContent = zhDisplay(e.dataset.nisec!, lang); });
    this.panel.querySelectorAll<HTMLElement>('[data-niwhen]').forEach((e) => { e.textContent = zhDisplay(e.dataset.niwhen!, lang); });
    this.panel.querySelectorAll<HTMLInputElement>('[data-q]').forEach((el) => {
      const ph = el.dataset.q === 'toc' ? s.tocSearch : s.rxSearch;
      el.placeholder = ph;
      el.setAttribute('aria-label', ph);
    });
    const niAltDict = this.modifyDict();
    this.panel.querySelectorAll<HTMLElement>('[data-ninote]').forEach((e) => {
      const raw = e.dataset.ninote!;
      const parts = niAltDict.length ? splitModify(raw, niAltDict) : [];
      if (!parts.some((p) => p.t === 'p')) { e.textContent = zhDisplay(raw, lang); return; }
      // 已在本方取穴裡的穴不必再標「另選」：那句話是在說本方自身
      const rowId = e.closest<HTMLElement>('li.grp-row')?.querySelector<HTMLElement>(':scope > .grp-btn')
        ?.dataset.grp?.replace(/^ni:/, '') ?? '';
      const own = new Set(NI_FORMULAS.filter((f) => f.id === rowId).flatMap((f) => niCodes(f)));
      e.innerHTML = parts.map((p) => {
        if (p.t === 's') return esc(zhDisplay(p.v, lang));
        const nm = esc(zhDisplay(p.v, lang));
        if (own.has(p.code)) return nm;
        if (p.extra) {
          return `<button type="button" class="ni-alt-pt rx-ex-btn" data-ex="${esc(p.code)}"` +
            ` data-exname="${esc(p.v)}" title="${esc(s.niAlt)}">${nm}</button>`;
        }
        return `<button type="button" class="ni-alt-pt" data-mod-code="${esc(p.code)}"` +
          ` title="${esc(s.niAlt)}">${nm}</button>`;
      }).join('');
    });
    this.panel.querySelectorAll<HTMLElement>('[data-rxcat-label]').forEach((e) => {
      e.textContent = (s as unknown as Record<string, string>)[`rxcat_${e.dataset.rxcatLabel}`];
    });
    this.panel.querySelectorAll<HTMLElement>('[data-cname]').forEach((e) => {
      const rx = this.customRx.find((r) => r.id === e.dataset.cname);
      e.textContent = rx ? zhDisplay(rx.name, lang) : '';
    });
    this.panel.querySelectorAll<HTMLElement>('[data-role]').forEach((e) => {
      e.textContent = (s as unknown as Record<string, string>)[`role_${e.dataset.role}`];
    });
    this.panel.querySelectorAll<HTMLElement>('[data-tbd]').forEach((e) => {
      e.textContent = zhDisplay(e.dataset.tbd!, lang);
    });
    this.panel.querySelectorAll<HTMLElement>('[data-tbp]').forEach((e) => {
      e.textContent = zhDisplay(e.dataset.tbp!, lang).replace(/[|｜]/g, ' · ');
    });
    this.panel.querySelectorAll<HTMLElement>('[data-tbm]').forEach((e) => {
      e.textContent = zhDisplay(e.dataset.tbm!, lang);
    });
    this.panel.querySelectorAll<HTMLElement>('[data-tbt]').forEach((e) => {
      e.textContent = zhDisplay(e.dataset.tbt!, lang);
    });
    this.panel.querySelectorAll<HTMLElement>('[data-toct]').forEach((e) => {
      e.textContent = zhDisplay(e.dataset.toct!, lang);
    });
    // 兼症列：證候名與療法／安全提示同樣走 zhDisplay，繁簡即時切
    for (const attr of ['tba', 'tbl', 'tbs', 'tbn', 'wbk', 'wby', 'wbm'] as const) {
      this.panel.querySelectorAll<HTMLElement>(`[data-${attr}]`).forEach((e) => {
        e.textContent = zhDisplay((e.dataset as Record<string, string>)[attr]!, lang);
      });
    }
    this.panel.querySelectorAll<HTMLElement>('[data-pname]').forEach((e) => {
      const code = e.dataset.pname!;
      const p = this.atlas.points.find((q) => q.code === code)!;
      e.textContent = lang === 'en' ? p.name_pinyin : zhDisplay(p.name_zh, lang);
    });
    // 加減句重建後要重跑奇穴標記（has3d），否則切語言後標籤失去可點樣式
    this.syncTbExtra();
  }

  /**
   * 教材針方「加減」：把原文裡的穴名切成可點標籤。
   * 361 穴給 data-mod-code，站內奇穴（太陽、印堂…）給 data-ex 沿用奇穴跳轉；
   * 奇穴層是非同步載入的，所以 syncTbExtra 之後會再填一次。
   */
  /** 加減切句用的穴位字典：361 穴（簡體名）＋奇穴層（繁名，多點組只留基名）。 */
  private modifyDict(): ModifyDictEntry[] {
    return [
      ...this.atlas.points.map((p) => ({ name: p.name_zh, code: p.code })),
      ...this.annoDoc.points
        .filter((p) => p.code && p.code.startsWith('EX'))
        .map((p) => ({ name: p.name.split(/[·・]/)[0], code: p.code!, extra: true })),
    ];
  }

  /** 一方加減句裡出現的穴碼（含奇穴 EX 碼；沒有落點者由呼叫端自然略過）。 */
  private tbModifyCodes(r: TextbookRx): string[] {
    return splitModify(r.modify, this.modifyDict())
      .filter((p): p is Extract<typeof p, { t: 'p' }> => p.t === 'p')
      .map((p) => p.code)
      // 只留模型裡真的有落點的穴位碼（奇穴 EX- 在 3D 層沒有點）
      .filter((code) => this.atlas.byId.has(`${code}_L`) || this.atlas.byId.has(`${code}_M`) || this.atlas.byId.has(`${code}_R`));
  }

  private fillTbModify() {
    const nodes = this.panel.querySelectorAll<HTMLElement>('[data-modrx]');
    if (!nodes.length) return;
    const lang = getLang();
    const dict = this.modifyDict();
    const map = new Map(TEXTBOOK_RX.map((r) => [r.id, r]));
    nodes.forEach((el) => {
      const r = map.get(el.dataset.modrx!);
      if (!r) return;
      el.innerHTML = splitModify(r.modify, dict).map((part) => {
        if (part.t === 's') return esc(zhDisplay(part.v, lang));
        const nm = esc(zhDisplay(part.v, lang));
        if (part.extra) {
          return `<button type="button" class="tb-mod-pt is-ex rx-ex-btn" data-ex="${esc(part.code)}"` +
            ` data-exname="${esc(part.v)}">${nm}</button>`;
        }
        return `<button type="button" class="tb-mod-pt" data-mod-code="${esc(part.code)}">${nm}</button>`;
      }).join('');
    });
  }

  /**
   * 針方面板篩選：輸入關鍵字後只留名稱或穴位含該字的方。
   * 分組列跟著可見子方顯隱；關鍵字打到分組名時該組全開。
   */
  /** 教材目錄的過濾：命中者整條現身，命中的速查組／科同時展開。 */
  private filterToc(qRaw: string) {
    const q = foldZh(qRaw.trim());
    const root = this.panel.querySelector('.toc-list');
    if (!root) return;
    const subs = [...root.querySelectorAll<HTMLElement>('li.grp-row')];
    subs.forEach((row) => {
      const ul = row.querySelector<HTMLElement>(':scope > ul');
      const hits = [...(ul?.querySelectorAll<HTMLElement>(':scope > li') ?? [])]
        .filter((li) => !q || foldZh(li.textContent ?? '').includes(q));
      [...(ul?.querySelectorAll<HTMLElement>(':scope > li') ?? [])].forEach((li) => {
        li.hidden = q ? !hits.includes(li) : false;
      });
      const nameHit = !!q && foldZh(row.querySelector<HTMLElement>(':scope > .grp-btn')?.textContent ?? '').includes(q);
      if (q && nameHit) [...(ul?.querySelectorAll<HTMLElement>(':scope > li') ?? [])].forEach((li) => { li.hidden = false; });
      const vis = hits.length || nameHit;
      row.hidden = !!q && !vis;
      if (ul) ul.hidden = !q || !vis;
      row.querySelector('.grp-exp')?.setAttribute('aria-expanded', String(!!q && !!vis));
    });
    // 章級列只受文字比對控制
    root.querySelectorAll<HTMLElement>('.toc-ch').forEach((li) => {
      li.hidden = !!q && !foldZh(li.textContent ?? '').includes(q);
    });
    const head = root.querySelector<HTMLElement>('.toc-head');
    if (head) head.hidden = !!q;
  }

  private filterFormulas(kind: 'tb' | 'ni', qRaw: string) {
    const q = foldZh(qRaw.trim());
    const root = this.panel.querySelector(kind === 'tb' ? '.tb-list' : '.ni-list');
    if (!root) return;
    const grpOf = (row: HTMLElement) =>
      row.querySelector<HTMLElement>(':scope > .grp-btn')?.dataset.grp ?? '';
    const isSec = (grp: string) => (kind === 'tb' ? grp.startsWith('tb-dis:') : grp.startsWith('ni-sec:'));
    const isFav = (grp: string) => kind === 'tb' && grp === 'tb-fav';
    const rows = [...root.querySelectorAll<HTMLElement>('li.grp-row')];

    // 一、方列先過
    rows.forEach((row) => {
      const grp = grpOf(row);
      if (!grp || isSec(grp) || isFav(grp)) return;
      const hit = !q || foldZh(row.textContent ?? '').includes(q);
      row.hidden = !hit;
      if (!hit) {
        const ul = row.querySelector<HTMLElement>(':scope > ul');
        if (ul) ul.hidden = true;
        row.querySelector('.grp-exp')?.setAttribute('aria-expanded', 'false');
      }
    });

    // 二、分組列依可見子方定顯隱
    rows.forEach((row) => {
      const grp = grpOf(row);
      if (isFav(grp)) { row.hidden = q ? true : this.rxFavs.length === 0; return; }
      if (!isSec(grp)) return;
      const ul = row.querySelector<HTMLElement>(':scope > ul');
      const exp = row.querySelector('.grp-exp');
      const subs = [...row.querySelectorAll<HTMLElement>(':scope > ul > li.grp-row')];
      const nameHit = !!q && foldZh(row.querySelector<HTMLElement>(':scope > .grp-btn')?.textContent ?? '').includes(q);
      if (nameHit) subs.forEach((sb) => { sb.hidden = false; });
      const vis = subs.filter((sb) => !sb.hidden).length;
      row.hidden = vis === 0;
      if (!ul) return;
      ul.hidden = q ? vis === 0 : true;
      exp?.setAttribute('aria-expanded', String(q ? vis > 0 : false));
    });
  }

  /**
   * 加減卡：一句加減原文一張卡，同一句在多張方上重複出現（面癱三型、項痹三型、落枕兩型共用）只留第一張，
   * 免得同一題在池裡出現三、四次。教材第六章多寫「加」，第七章多寫「配」，兩者都收。
   */
  private rvModifyCards(): { id: string; text: string }[] {
    const seen = new Set<string>();
    const out: { id: string; text: string }[] = [];
    for (const r of TEXTBOOK_RX) {
      if (!isModifyQuestion(r.modify)) continue;
      const key = r.modify.trim();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id: r.id, text: key });
    }
    return out;
  }

  /**
   * 配穴卡：一組辨證配穴一張卡。同一組配穴常掛在好幾張方上（肝俞＋腎俞在六張方都出現），
   * 用配穴組去重，只留第一張，免得同一題重複出。
   */
  private rvAdjunctCards(): { id: string; codes: string[]; extras: string[] }[] {
    const seen = new Set<string>();
    const out: { id: string; codes: string[]; extras: string[] }[] = [];
    for (const r of TEXTBOOK_RX) {
      const codes = r.adjunct;
      const extras = r.adjunctExtra.map((e) => e.name);
      if (!codes.length && !extras.length) continue;
      const key = [...codes, ...extras.map((n) => `EX:${n}`)].join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id: r.id, codes, extras });
    }
    return out;
  }

  /** 複習卡池：361 穴（問所屬經脈）＋教材奇穴（問所在分區）＋教材 195 方（問取穴）＋加減卡。 */
  private rvPool(): string[] {
    const codes = [...new Set(this.atlas.points.map((p) => p.code))];
    return [
      ...codes.map((c) => `p:${c}`),
      ...POINT_LOC.map((p) => `pl:${p.code}`),
      ...this.rvExtraGroups().map((g) => `x:${g.num}`),
      ...this.rvExtraGroups().filter((g) => g.ind.trim()).map((g) => `xa:${g.num}`),
      ...this.rvExtraLocIds(),
      ...TEXTBOOK_RX.map((r) => `r:${r.id}`),
      ...this.rvAdjunctCards().map((c) => `ra:${c.id}`),
      ...this.rvModifyCards().map((c) => `rm:${c.id}`),
    ];
  }

  /** 穴碼轉中文穴名（針灸內容一律寫穴名，不寫 LU5 這類代號）；查不到才退回代號。 */
  private codeName(code: string): string {
    if (!this.rvCodeNames) {
      this.rvCodeNames = new Map();
      for (const p of this.atlas.points) if (!this.rvCodeNames.has(p.code)) this.rvCodeNames.set(p.code, p.name_zh);
    }
    return zhDisplay(this.rvCodeNames.get(code) ?? code, getLang());
  }

  /** 分區鍵轉目前語言的區名（head_neck → blockHeadNeck）。 */
  private blockLabel(block: string): string {
    const s = t() as unknown as Record<string, string>;
    const key = 'block' + block.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
    return s[key] ?? block;
  }

  /** 有位置句的內建奇穴組：一組一張定位卡（第八型）。 */
  private rvExtraLocIds(): string[] {
    return this.rvExtraGroups().filter((g) => this.extraLoc.get(g.name)?.loc).map((g) => `xl:${g.num}`);
  }

  /** 內建奇穴按「組」去重（一個穴組一張卡，不按成員拆開）。 */
  private rvExtraGroups(): { num: string; name: string; ind: string; block: string }[] {
    const map = new Map<string, { num: string; name: string; ind: string; block: string }>();
    for (const p of this.annoDoc.points) {
      if (p.origin !== 'builtin' || !p.grp) continue;
      const num = p.id.split('-')[1] ?? '';
      if (!num || map.has(num)) continue;
      map.set(num, { num, name: p.grp, ind: p.ind ?? '', block: p.block ?? '' });
    }
    return [...map.values()];
  }

  /** 一張卡的題幹、選項與正解；資料缺漏回 null，呼叫端跳過。 */
  private rvQuestion(id: string): { id: string; prompt: string; options: string[]; answer: number } | null {
    const lang = getLang(); const s = t();
    if (id.startsWith('xa:')) {
      const all = this.rvExtraGroups().filter((g) => g.ind.trim());
      const g = all.find((x) => x.num === id.slice(3));
      if (!g) return null;
      // 主治原文一長串，選項只取第一段（第一個「；」前）再截 12 字，維持單題好讀
      const clip = (text: string) => {
        const head = text.split('；')[0].trim() || text.trim();
        return head.length > 12 ? `${head.slice(0, 12)}…` : head;
      };
      const ans = clip(g.ind.trim());
      const pool = all.map((x) => clip(x.ind.trim()));
      const o = buildOptions(ans, pool, 4, seedOf(id));
      return { id, prompt: `${zhDisplay(g.name, lang)} · ${s.rvQind}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('xl:')) {
      // 奇穴名→大概位置句：干擾句先取同分區（頭頸、胸腹…），不足三個才補其他區
      const num = id.slice(3);
      const g = this.rvExtraGroups().find((x) => x.num === num);
      const loc = g ? this.extraLoc.get(g.name)?.loc : undefined;
      if (!g || !loc) return null;
      const ans = zhDisplay(loc, lang);
      const entries = [...this.extraLoc.entries()].filter(([n, v]) => n !== g.name && !!v.loc);
      const myBlock = this.extraLoc.get(g.name)?.block ?? '';
      const same = entries.filter(([, v]) => myBlock && v.block === myBlock);
      const src = same.length >= 3 ? same : entries;
      const pool = src.map(([, v]) => zhDisplay(v.loc, lang));
      const o = buildOptions(ans, pool, 4, seedOf(id));
      return { id, prompt: `${zhDisplay(g.name, lang)} — ${s.rvQlocEx}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('x:')) {
      const g = this.rvExtraGroups().find((x) => x.num === id.slice(2));
      if (!g || !g.block) return null;
      const ans = this.blockLabel(g.block);
      const pool = EXTRA_BLOCKS.map((b) => this.blockLabel(b));
      const o = buildOptions(ans, pool, 4, seedOf(id));
      return { id, prompt: `${zhDisplay(g.name, lang)} · ${s.rvQpart}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('p:')) {
      const code = id.slice(2);
      const p = this.atlas.points.find((x) => x.code === code);
      if (!p) return null;
      const ans = meridianName(p.meridian, lang);
      const pool = MERIDIANS.map((m) => meridianName(m.code, lang));
      const o = buildOptions(ans, pool, 4, seedOf(id));
      return { id, prompt: `${zhDisplay(p.name_zh, lang)} · ${s.rvQmer}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('ra:')) {
      // 配穴卡：病名·證型 → 那一組辨證配穴（穴名，不寫代號）
      const cards = this.rvAdjunctCards();
      const card = cards.find((c) => c.id === id.slice(3));
      if (!card) return null;
      const one = TEXTBOOK_RX.find((r) => r.id === card.id)!;
      const namesOf = (c: { codes: string[]; extras: string[] }) =>
        [...c.codes.map((n) => this.codeName(n)), ...c.extras.map((n) => zhDisplay(n, lang))].join('、');
      const ans = namesOf(card);
      // 難度分三檔：易＝全池抽；中＝至少一個同病或同經；難＝同病同經；干擾不足自動降一檔
      const want = this.raTier();
      let used = want;
      const others = cards.filter((c) => c !== card);
      const disOf = (c: { id: string }) => TEXTBOOK_RX.find((r) => r.id === c.id)?.disease ?? '';
      const myMer = this.merSetOf(card.codes);
      const sameDis = others.filter((c) => disOf(c) === one.disease);
      const sameMer = others.filter((c) => [...this.merSetOf(c.codes)].some((m) => myMer.has(m)));
      const both = sameDis.filter((c) => sameMer.includes(c));
      let front: string[] = [];
      if (want === 'hard') {
        front = [...both.map(namesOf), ...sameDis.map(namesOf)];
        if (new Set(front).size < 3) used = 'mid';
      }
      if (used === 'mid') {
        front = [...new Set([...both.map(namesOf), ...sameDis.map(namesOf), ...sameMer.map(namesOf)])];
        if (front.length < 1) used = 'easy';
      }
      if (used === 'easy') front = [];
      const o = this.optionsFront(ans, front, others.map(namesOf), id);
      const head = one.pattern.trim() ? `${zhDisplay(one.disease, lang)} · ${zhDisplay(one.pattern, lang)}` : zhDisplay(one.disease, lang);
      const tail = used === want ? '' : `（${s.rvTierFallback.replace('{t}', this.raTierLabel(used))}）`;
      return { id, prompt: `${head} — ${s.rvQadj}${tail}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('pl:')) {
      // 穴名→定位句：干擾句取同經鄰穴，答不出來時也看得出是「同經」的差別
      const code = id.slice(3);
      const one = POINT_LOC.find((p) => p.code === code);
      if (!one) return null;
      const ans = zhDisplay(one.loc, lang);
      const sameMer = POINT_LOC.filter((p) => p.mer === one.mer && p.code !== code);
      // 同經至少湊得出三個干擾句就用同經，否則補其他經（心包、心經只有 9 穴也夠）
      const others = POINT_LOC.filter((p) => p.mer !== one.mer);
      const src = sameMer.length >= 3 ? sameMer : [...sameMer, ...others];
      const pool = src.map((p) => zhDisplay(p.loc, lang));
      const o = buildOptions(ans, pool, 4, seedOf(id));
      return { id, prompt: `${zhDisplay(one.name, lang)} — ${s.rvQloc}`, options: o.options, answer: o.answer };
    }
    if (id.startsWith('rm:')) {
      // 只收真正的加減法（「某症加某穴」「某症配某穴」）；教材註記式的說明不出題，重複句只出一張
      const cards = this.rvModifyCards();
      const hitCard = cards.find((c) => c.id === id.slice(3));
      if (!hitCard) return null;
      const one = TEXTBOOK_RX.find((r) => r.id === hitCard.id) ?? null;
      if (!one) return null;
      const clip = (text: string) => {
        const shown = zhDisplay(text.trim(), lang);
        return shown.length > 26 ? `${shown.slice(0, 26)}…` : shown;
      };
      const ans = clip(hitCard.text);
      const o = buildOptions(ans, cards.map((c) => clip(c.text)), 4, seedOf(id));
      const head = one.pattern.trim() ? `${zhDisplay(one.disease, lang)} · ${zhDisplay(one.pattern, lang)}` : zhDisplay(one.disease, lang);
      return { id, prompt: `${head} — ${s.rvQmod}`, options: o.options, answer: o.answer };
    }
    const rx = TEXTBOOK_RX.find((r) => r.id === id.slice(2));
    if (!rx || !rx.main.length) return null;
    const ans = rx.main.map((n) => this.codeName(n)).join('、');
    const pool = TEXTBOOK_RX.filter((r) => r.main.length)
      .map((r) => r.main.map((n) => this.codeName(n)).join('、'));
    const o = buildOptions(ans, pool, 4, seedOf(id));
    return { id, prompt: `${zhDisplay(rx.disease, lang)} · ${zhDisplay(rx.pattern, lang)} — ${s.rvQrx}`, options: o.options, answer: o.answer };
  }

  /** 今日配穴檔位：'auto' 依日期三天一循環（易→中→難），手動就照手動。 */
  private raTier(): 'easy' | 'mid' | 'hard' {
    if (this.raTierMode !== 'auto') return this.raTierMode;
    return raTierOfDay();
  }

  /** 檔位的中文名（面板與題幹降檔提示共用）。 */
  private raTierLabel(k: 'easy' | 'mid' | 'hard'): string {
    const s = t();
    return k === 'easy' ? s.rvTierEasy : k === 'mid' ? s.rvTierMid : s.rvTierHard;
  }

  /** 一組穴碼涉及的經脈（穴碼去尾數字；奇穴 EX- 不計）。 */
  private merSetOf(codes: string[]): Set<string> {
    const out = new Set<string>();
    for (const c of codes) {
      const m = /^([A-Z]{2})\d+$/.exec(c.trim());
      if (m) out.add(m[1]);
    }
    return out;
  }

  /** 先放指定干擾項、再從其餘補滿三個，正解插在固定位置（同題重播順序一致）。 */
  private optionsFront(ans: string, front: string[], back: string[], id: string): { options: string[]; answer: number } {
    const seen = new Set([ans]);
    const picks: string[] = [];
    for (const v of [...front, ...back]) {
      if (picks.length >= 3) break;
      if (!v || seen.has(v)) continue;
      seen.add(v);
      picks.push(v);
    }
    const r = rng(seedOf(id));
    const at = Math.floor(r() * (picks.length + 1));
    picks.splice(at, 0, ans);
    return { options: picks, answer: at };
  }

  /** 兩份名單：未掌握（答錯過、還沒連對兩次）與上次答錯（最近一次是錯的）。 */
  private renderRvLists() {
    const pool = this.rvPool();
    const pairs: Array<[string, string, string[]]> = [
      ['[data-rv-weak-box]', '[data-rv-weak-n]', weakIds(this.rvStats, pool)],
      ['[data-rv-last-box]', '[data-rv-last-n]', lastWrongIds(this.rvStats, pool)],
    ];
    for (const [sel, countSel, ids] of pairs) {
      const wrap = this.panel.querySelector<HTMLElement>(sel);
      const n = this.panel.querySelector<HTMLElement>(countSel);
      const ul = wrap?.querySelector<HTMLElement>('.rv-chips');
      if (!wrap || !n || !ul) continue;
      wrap.hidden = ids.length === 0;
      n.textContent = String(ids.length);
      ul.innerHTML = this.rvChips(ids);
    }
  }

  /** 卡片的顯示名：穴位給穴名，針方給「病症·證型」。 */
  private rvCardLabel(id: string): string {
    const lang = getLang();
    if (id.startsWith('x')) {
      const num = id.slice(id.indexOf(':') + 1);
      const g = this.rvExtraGroups().find((x) => x.num === num);
      return g ? zhDisplay(g.name, lang) : num;
    }
    if (id.startsWith('p:')) {
      const p = this.atlas.points.find((x) => x.code === id.slice(2));
      return p ? zhDisplay(p.name_zh, lang) : id.slice(2);
    }
    const rid = id.slice(id.indexOf(':') + 1);
    const r = TEXTBOOK_RX.find((x) => x.id === rid);
    return r ? `${zhDisplay(r.disease, lang)}·${zhDisplay(r.pattern, lang)}` : rid;
  }

  /** 把一份卡片 id 清單畫成小標籤；超過十二張只畫前十二張，其餘給數字。 */
  private rvChips(ids: string[]): string {
    const s = t();
    const head = ids.slice(0, 12);
    const rest = ids.length - head.length;
    return head.map((id) =>
      `<li><button type="button" class="rv-chip" data-rv-card="${esc(id)}">${esc(this.rvCardLabel(id))}</button></li>`).join('') +
      (rest > 0 ? `<li class="rv-more">${esc(s.rvMore.replace('{n}', String(rest)))}</li>` : '');
  }

  /** 更新面板上的到期數；答題中則重繪當前那題（語言切換時也走這裡）。 */
  private renderReview() {
    const box = this.panel?.querySelector<HTMLElement>('[data-rv-box]');
    const dueEl = this.panel?.querySelector<HTMLElement>('[data-rv-due]');
    if (!box || !dueEl) return;
    const pool = this.rvPool();
    dueEl.textContent = String(dueIds(this.rvStats, pool, Date.now()).length);
    this.renderRvKinds();
    this.renderRvTier();
    this.renderRvToday();
    this.renderRvTypes();
    this.renderRvLists();
    if (this.rvIdx < 0) { box.hidden = true; box.innerHTML = ''; return; }
    this.renderRvQuestion();
  }

  /** 卡池 id 的前綴就是題型（p/x/xa/r/rm），只練某一型時在這裡過濾。 */
  private kindPool(pool: string[], kind: string | null = this.rvKind): string[] {
    if (!kind) return pool;
    return pool.filter((id) => id.slice(0, id.indexOf(':')) === kind);
  }

  /** 五型 chips：點一下只練那一型，再點一次回到混合。chip 上帶該型到期數。 */
  private renderRvKinds() {
    const el = this.panel?.querySelector<HTMLElement>('[data-rv-kinds]');
    if (!el) return;
    const s = t();
    const all = this.rvPool();
    const names: Record<string, string> = { p: s.rvKp, pl: s.rvKpl, x: s.rvKx, xl: s.rvKxl, xa: s.rvKxa, r: s.rvKr, ra: s.rvKra, rm: s.rvKrm };
    const kinds = ['p', 'pl', 'x', 'xl', 'xa', 'r', 'ra', 'rm'].filter((k) => this.kindPool(all, k).length > 0);
    const now = Date.now();
    const chip = (k: string | null, label: string) => {
      const n = dueIds(this.rvStats, this.kindPool(all, k), now).length;
      const on = (k ?? null) === this.rvKind;
      return `<button type="button" class="rbtn rv-kind${on ? ' on' : ''}" data-rv-kind="${esc(k ?? '')}"` +
        ` aria-pressed="${on}">${esc(label)}<i>${n}</i></button>`;
    };
    el.innerHTML = chip(null, s.rvAll) + kinds.map((k) => chip(k, names[k] ?? k)).join('');
  }

  /** 配穴難度列：自動（今日檔位）與易／中／難三檔，點一下鎖該檔。 */
  private renderRvTier() {
    const el = this.panel?.querySelector<HTMLElement>('[data-rv-tier]');
    if (!el) return;
    const s = t();
    const cur = this.raTier();
    const mode = this.raTierMode;
    const btn = (k: 'auto' | 'easy' | 'mid' | 'hard', label: string) =>
      `<button type="button" class="rbtn rv-tier-btn${mode === k ? ' on' : ''}" data-rv-tier-set="${k}"` +
      ` aria-pressed="${mode === k}">${esc(label)}</button>`;
    el.innerHTML = `<span class="rv-tier-lbl">${esc(s.rvTierLabel)}</span>` +
      btn('auto', `${s.rvTierAuto}·${this.raTierLabel(cur)}`) +
      btn('easy', s.rvTierEasy) + btn('mid', s.rvTierMid) + btn('hard', s.rvTierHard);
  }

  /** 今日進度：今天答了幾題、對了幾個。跨日自動歸零，所以只顯示當天。 */
  private renderRvToday() {
    const el = this.panel?.querySelector<HTMLElement>('[data-rv-today]');
    if (!el) return;
    const s = t();
    const d = this.rvDaily;
    const pct = d.done > 0 ? `${Math.round((d.right / d.done) * 100)}%` : '—';
    el.textContent = `${s.rvToday.replace('{d}', String(d.done)).replace('{r}', String(d.right))} · ${pct}`;
  }

  /** 各題型正確率：看得出哪一型弱，下一輪就專門練那一型。 */
  private renderRvTypes() {
    const el = this.panel?.querySelector<HTMLElement>('[data-rv-types]');
    if (!el) return;
    const s = t();
    const rows = typeStats(this.rvStats, this.rvPool());
    const names: Record<string, string> = { p: s.rvKp, pl: s.rvKpl, x: s.rvKx, xl: s.rvKxl, xa: s.rvKxa, r: s.rvKr, ra: s.rvKra, rm: s.rvKrm };
    el.innerHTML = `<p class="rv-lt">${esc(s.rvTypes)}</p><ul class="rv-type-rows">` +
      rows.map((r) => {
        const n = r.right + r.wrong;
        const pct = r.rate === null ? '—' : `${Math.round(r.rate * 100)}%`;
        return `<li><span class="rv-tk">${esc(names[r.kind] ?? r.kind)}</span>` +
          `<span class="mk">${n}/${r.total}</span>` +
          `<b class="rv-tp">${pct}</b></li>`;
      }).join('') + `</ul>`;
  }

  private renderRvQuestion() {
    const box = this.panel.querySelector<HTMLElement>('[data-rv-box]');
    if (!box) return;
    const s = t();
    box.hidden = false;
    if (this.rvIdx >= this.rvDeck.length) {
      const right = this.rvRound.filter((r) => r.ok).length;
      const wrong = this.rvRound.filter((r) => !r.ok);
      const miss = wrong.length
        ? `<p class="rv-lt">${esc(s.rvWrongList)}<span class="mk">${wrong.length}</span></p>` +
          `<ul class="rv-chips">${wrong.map((r) =>
            `<li><button type="button" class="rv-chip" data-rv-card="${esc(r.id)}">${esc(this.rvCardLabel(r.id))}</button></li>`
          ).join('')}</ul>`
        : '';
      box.innerHTML = `<p class="rv-q">${esc(s.rvDone)}</p>` +
        `<p class="rv-score">${esc(s.rvRoundScore.replace('{r}', String(right)).replace('{n}', String(this.rvRound.length)))}</p>` +
        miss +
        `<div class="b-row rv-actions"><button type="button" class="btn" data-rv-start>${esc(s.rvStart)}</button>` +
        `<button type="button" class="btn" data-rv-quit>${esc(s.rvQuit)}</button></div>`;
      this.rvIdx = -1;
      return;
    }
    const q = this.rvQuestion(this.rvDeck[this.rvIdx]);
    if (!q) { this.rvIdx++; this.renderRvQuestion(); return; }
    const prog = s.rvProgress.replace('{i}', String(this.rvIdx + 1)).replace('{n}', String(this.rvDeck.length));
    box.innerHTML = `<p class="rv-prog">${esc(prog)}</p><p class="rv-q">${esc(q.prompt)}</p>` +
      `<ul class="rv-opts">${q.options.map((o, i) =>
        `<li><button type="button" class="rv-opt" data-rv-ans="${i}">${esc(o)}</button></li>`).join('')}</ul>` +
      `<p class="rv-fb" data-rv-fb hidden></p>` +
      `<div class="b-row rv-actions"><button type="button" class="btn" data-rv-next hidden>${esc(s.rvNext)}</button>` +
      `<button type="button" class="btn" data-rv-quit>${esc(s.rvQuit)}</button></div>`;
    if (this.rvPicked !== null) this.paintRvAnswer(q);
  }

  /** 作答後把對錯標在選項上，並顯示正解。 */
  private paintRvAnswer(q: { options: string[]; answer: number }) {
    const box = this.panel.querySelector<HTMLElement>('[data-rv-box]');
    if (!box) return;
    const s = t();
    box.querySelectorAll<HTMLButtonElement>('[data-rv-ans]').forEach((b) => {
      b.disabled = true;
      const i = +b.dataset.rvAns!;
      if (i === q.answer) b.classList.add('is-right');
      else if (i === this.rvPicked) b.classList.add('is-wrong');
    });
    const fb = box.querySelector<HTMLElement>('[data-rv-fb]');
    if (fb) {
      fb.hidden = false;
      fb.textContent = `${this.rvPicked === q.answer ? s.rvRight : s.rvWrong}：${q.options[q.answer]}`;
      fb.classList.toggle('is-right', this.rvPicked === q.answer);
    }
    const nx = box.querySelector<HTMLElement>('[data-rv-next]');
    if (nx) nx.hidden = false;
  }

  private answerRv(i: number) {
    if (this.rvIdx < 0 || this.rvPicked !== null) return;
    const id = this.rvDeck[this.rvIdx];
    const q = this.rvQuestion(id);
    if (!q) return;
    this.rvPicked = i;
    const ok = i === q.answer;
    this.rvStats = grade(this.rvStats, id, ok);
    saveStats(this.rvStats);
    this.rvRound.push({ id, ok });
    this.rvDaily = bumpDaily(this.rvDaily, ok);
    saveDaily(this.rvDaily);
    this.renderRvQuestion();
    this.renderRvLists();
    this.renderRvToday();
    this.renderRvTypes();
    this.renderRvKinds();
  }

  /**
   * 一輪內的出題順序：上次答錯的先出，其次是未掌握，最後才是其他到期卡。
   * 同組內用卡 id 當種子洗牌，同一天重開順序一致。
   */
  private rvOrder(ids: string[]): string[] {
    const pool = this.rvPool();
    const last = new Set(lastWrongIds(this.rvStats, pool));
    const weak = new Set(weakIds(this.rvStats, pool));
    const bucket = (id: string) => (last.has(id) ? 0 : weak.has(id) ? 1 : 2);
    const rand = rng(seedOf(ids.slice(0, 40).join('|')));
    const groups: string[][] = [[], [], []];
    for (const id of ids) groups[bucket(id)].push(id);
    for (const g of groups) {
      for (let i = g.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [g[i], g[j]] = [g[j], g[i]];
      }
    }
    return [...groups[0], ...groups[1], ...groups[2]];
  }

  /**
   * 新中醫針方在 3D 上的疊層：進針點、腳跟終點、一支透針、起針區小圈。
   * 只借標注層的三個容器畫，不寫進 annoDoc，所以不會污染使用者的標註存檔。
   */
  private tcmOverlay() {
    const r = this.tcmId ? tcmRxById(this.tcmId) : undefined;
    if (!r) return null;
    const ink = new THREE.Color('#8a3b2b');
    const dbl = new Set(r.double ?? []);
    // 雙側穴在雙側方裡取左右兩邊；單側方（男左女右）只取當前那一側；任脈等中線穴取 _M
    const sidesOf = (c: string, bilateral: boolean): ('L' | 'R' | 'M')[] => {
      if (!dbl.has(c)) return ['M'];
      if (bilateral) return ['L', 'R'];
      return [this.tcmSide];
    };
    const get = (c: string, sd: string) => this.atlas.byId.get(`${c}_${sd}`)
      ?? this.atlas.byId.get(`${c}_M`) ?? this.atlas.byId.get(`${c}_L`) ?? this.atlas.byId.get(`${c}_R`);

    const bilateral = r.sideRule === 'bilateral';
    const markers: { pos: [number, number, number]; color: THREE.Color; ring?: boolean; size?: number }[] = [];
    const seen = new Set<string>();
    for (const c of r.main) {
      for (const sd of sidesOf(c, bilateral)) {
        const p = get(c, sd);
        if (!p || seen.has(`${c}_${sd}`)) continue;
        seen.add(`${c}_${sd}`);
        const isDbl = dbl.has(c) && bilateral;
        markers.push({ pos: [p.pos[0], p.pos[1], p.pos[2]], color: ink, ring: true, size: isDbl ? 1.2 : 1.3 });
      }
    }

    const links: { a: [number, number, number]; b: [number, number, number]; via?: [number, number, number][]; radius?: number }[] = [];
    const areas: { shape: 'polygon'; pts: [number, number, number][]; color?: string; opacity?: number }[] = [];
    // 透針與起針區只在有寫的方上畫：多穴方是各穴直刺，沒有「一支針穿過去」這回事
    const fromP = r.through ? get(r.through.from, bilateral ? 'M' : this.tcmSide) : undefined;
    if (r.through && fromP) {
      const pos = fromP.pos as [number, number, number];
      const heel = this.tcmHeel(r);
      if (heel) {
        markers.push({ pos: heel, color: ink, ring: true, size: 1.15 });
        // 足內側是凹面，直線會整支埋在皮下看不到；沿法線抬起、中段再加抬，畫成貼著足弓走的折線
        const n0 = this.v.body.normalAt(new THREE.Vector3(pos[0], pos[1], pos[2]));
        const n1 = this.v.body.normalAt(new THREE.Vector3(heel[0], heel[1], heel[2]));
        const lift = (q: [number, number, number], n: THREE.Vector3 | null, mm: number): [number, number, number] =>
          n ? [q[0] + n.x * mm, q[1] + n.y * mm, q[2] + n.z * mm] : q;
        const a = lift(pos, n0, 6);
        const b = lift(heel, n1, 6);
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const nm = this.v.body.normalAt(new THREE.Vector3(mid[0], mid[1], mid[2]));
        links.push({ a, b, via: [lift(mid, nm, 14)], radius: 2.2 });
      }
      const rr = r.through.areaRadius ?? 0;
      if (rr > 0) {
        const n = this.v.body.normalAt(new THREE.Vector3(pos[0], pos[1], pos[2]));
        if (n) {
          // 以穴位為心、在切平面上畫十二邊形，再沿法線抬 2.5 mm 貼皮
          const seed = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
          const t1 = new THREE.Vector3().crossVectors(n, seed).normalize();
          const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
          const ring: [number, number, number][] = [];
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const cx = pos[0] + (t1.x * Math.cos(a) + t2.x * Math.sin(a)) * rr + n.x * 2.5;
            const cy = pos[1] + (t1.y * Math.cos(a) + t2.y * Math.sin(a)) * rr + n.y * 2.5;
            const cz = pos[2] + (t1.z * Math.cos(a) + t2.z * Math.sin(a)) * rr + n.z * 2.5;
            ring.push([cx, cy, cz]);
          }
          areas.push({ shape: 'polygon', pts: ring, color: '#8a3b2b', opacity: 0.22 });
        }
      }
    }
    return { markers, links, areas };
  }

  /** 打開一條新中醫針方：隔離取穴、畫透針與起針區，並在面板顯示方卡。 */
  private selectTcmRx(id: string, side?: 'L' | 'R') {
    const r = tcmRxById(id);
    if (!r) return;
    this.tcmId = id;
    this.tcmSide = side ?? 'L';   // 男左女右：預設男方取左，卡片上可切
    this.isolate = null;
    this.annoGroup = null;
    this.annoBlock = null;
    // 群組鍵沿用針方的隔離機制，讓「只亮這一方」與清單列狀態一致
    this.groupSel = `tcm:${id}`;
    this.renderTcmCard();
    this.renderAnnos();      // 重畫標注層：只放這一方的透針、終點與起針區
    this.refresh();          // 重算 361 穴（隔離到主穴）
    this.frameTcmRx(r);
  }

  /** 方卡：名稱、取穴、透針、起針區、側別、說明與來源。缺的欄位不顯示，不留空格。 */
  private renderTcmCard() {
    const box = this.panel.querySelector<HTMLElement>('[data-tcm-card]');
    if (!box) return;
    const r = this.tcmId ? tcmRxById(this.tcmId) : undefined;
    if (!r) { box.hidden = true; box.innerHTML = ''; return; }
    const s = t();
    const lang = getLang();
    const bilateral = r.sideRule === 'bilateral';
    const dbl = new Set(r.double ?? []);
    const get = (c: string, sd: string) => this.atlas.byId.get(`${c}_${sd}`)
      ?? this.atlas.byId.get(`${c}_M`) ?? this.atlas.byId.get(`${c}_L`) ?? this.atlas.byId.get(`${c}_R`);
    // 取穴只寫中文穴名，不帶代號：方卡是給人看的，不是給程式看的
    const chips = r.main.map((c) => {
      const one = dbl.has(c);
      const p = get(c, one ? (bilateral ? 'L' : this.tcmSide) : 'M');
      if (!p) return '';
      const alt = r.alias?.[c];
      return `<button type="button" class="rv-chip" data-mod-code="${esc(p.code)}">` +
        `${esc(zhDisplay(p.name_zh, lang))}${alt ? `<i class="tcm-alias">又名${esc(alt)}</i>` : ''}` +
        `${one ? `<i class="tcm-dual">${esc(s.tcmBoth)}</i>` : ''}</button>`;
    }).join('');
    const sideLine = bilateral
      ? `<p class="tcm-line"><span class="tcm-k">${esc(s.tcmSide)}</span>${esc(s.tcmBilateral)}</p>`
      : `<p class="tcm-line"><span class="tcm-k">${esc(s.tcmSide)}</span>` +
        `<button type="button" class="blk-btn${this.tcmSide === 'L' ? ' on' : ''}" data-tcm-side="L">${esc(s.tcmMale)}</button>` +
        `<button type="button" class="blk-btn${this.tcmSide === 'R' ? ' on' : ''}" data-tcm-side="R">${esc(s.tcmFemale)}</button></p>`;
    box.hidden = false;
    box.innerHTML =
      `<div class="tcm-head"><b>${esc(r.name)}</b><span class="mk">${esc(r.school)}</span></div>` +
      `<p class="tcm-line"><span class="tcm-k">${esc(s.rxTbMain)}</span><span class="tcm-chips">${chips}</span></p>` +
      (r.needle ? `<p class="tcm-line"><span class="tcm-k">${esc(r.through ? s.tcmThrough : s.tcmNeedle)}</span>${esc(r.needle)}</p>` : '') +
      (r.area ? `<p class="tcm-line"><span class="tcm-k">${esc(s.tcmArea)}</span>${esc(r.area)}</p>` : '') +
      sideLine +
      (r.note ? `<p class="anno-hint">${esc(r.note)}</p>` : '') +
      `<p class="anno-hint tcm-src">${esc(r.source)}</p>`;
  }

  /** 取景：有透針就連終點一起框（要看清整支針）；多穴方框全部主穴即可。 */
  private frameTcmRx(r: TcmRx) {
    const bilateral = r.sideRule === 'bilateral';
    const get = (c: string, sd: string) => this.atlas.byId.get(`${c}_${sd}`)
      ?? this.atlas.byId.get(`${c}_M`) ?? this.atlas.byId.get(`${c}_L`) ?? this.atlas.byId.get(`${c}_R`);
    const pts: { pos: [number, number, number] }[] = [];
    for (const c of r.main) {
      const p = get(c, bilateral ? 'L' : this.tcmSide);
      if (p) pts.push({ pos: [p.pos[0], p.pos[1], p.pos[2]] });
    }
    const heel = this.tcmHeel(r);
    if (heel) pts.push({ pos: heel });
    if (r.through) {
      // 一支針要看得懂：視幅至少一隻足的大小，退遠一點，別貼在皮膚上
      this.framePoints(pts, { margin: 2.2, minDist: 620, minSpan: 240, dirOf: 0 });
    } else {
      this.framePoints(pts, { margin: 1.9, minDist: 460, minSpan: 300 });
    }
  }

  /**
   * 透針終點：同側腳後跟。
   * 取崑崙（BL60，跟腱外側）與太溪（KI3，跟腱內側前方）的中點，往後（離開足底方向）推 4 mm，
   * 落在跟腱正中；模型沒有單獨的「腳跟」標記，只能用兩個既有穴夾出來。
   */
  private tcmHeel(r: TcmRx): [number, number, number] | null {
    if (r.through?.to !== 'heel') return null;
    const a = this.atlas.byId.get(`BL60_${this.tcmSide}`);
    const b = this.atlas.byId.get(`KI3_${this.tcmSide}`);
    if (!a || !b) return null;
    const x = (a.pos[0] + b.pos[0]) / 2;
    const y = (a.pos[1] + b.pos[1]) / 2;
    const z = (a.pos[2] + b.pos[2]) / 2;
    const n = this.v.body.normalAt(new THREE.Vector3(x, y, z));
    const push = 4;
    return n ? [x + n.x * push, y + n.y * push, z + n.z * push] : [x, y, z];
  }

  /** 清單上的卡片：穴位跳到 3D 並開卡，針方跳到該方並隔離。 */
  /**
   * 從複習卡跳到對應的實物：穴位卡跳 361 穴，奇穴組跳該組第一個落點並開標註卡，
   * 針方（取穴、加減）跳那一方。奇穴以前會被當成針方 id 去開方，開出來是空的。
   */
  private rvJump(id: string) {
    const i = id.indexOf(':');
    const kind = i > 0 ? id.slice(0, i) : 'p';
    const rest = i > 0 ? id.slice(i + 1) : id;
    if (kind === 'p') {
      const p = this.atlas.byId.get(`${rest}_L`) || this.atlas.byId.get(`${rest}_M`) || this.atlas.byId.get(`${rest}_R`);
      if (p) this.select(p, true);
      return;
    }
    if (kind === 'x' || kind === 'xl' || kind === 'xa') {
      const hit = this.annoDoc.points.find((x) => x.origin === 'builtin' && x.id.split('-')[1] === rest);
      if (!hit) return;
      this.pickAnno(hit.id);
      this.panel.querySelector<HTMLElement>(`[data-anno-pick="${hit.id}"]`)?.scrollIntoView({ block: 'center' });
      return;
    }
    this.openRxTab(`tb:${rest}`);
  }

  /** 開一輪：取到期卡最多十張，順序由卡 id 決定，同一天重開順序一致。 */
  private startRv(only?: 'weak' | 'last') {
    const s = t();
    const box = this.panel.querySelector<HTMLElement>('[data-rv-box]');
    const pool = this.kindPool(this.rvPool());
    // 平常走每日牌組（到期 30＋新卡 10，同一天重開同一組）；
    // 從錯題或弱點按鈕進來才用另一個池，各取 10 張。
    const due = only === 'weak' ? weakIds(this.rvStats, pool)
      : only === 'last' ? lastWrongIds(this.rvStats, pool)
      : dailyDeck(this.rvStats, pool, this.rvDaily.ids, Date.now());
    if (!due.length) {
      this.rvIdx = -1;
      if (box) { box.hidden = false; box.innerHTML = `<p class="rv-q">${esc(s.rvEmpty)}</p>`; }
      return;
    }
    if (!only) {
      this.rvDaily = { ...this.rvDaily, ids: due };
      saveDaily(this.rvDaily);
    }
    this.rvDeck = mixDeck(this.rvOrder(due), only ? 10 : due.length);
    this.rvIdx = 0;
    this.rvPicked = null;
    this.rvRound = [];
    this.renderRvQuestion();
  }

  /** 全部卡匯出成 Anki 可讀的 TSV（front / back / tags）。 */
  /** 取生成的記憶卡資料檔；取不到（離線或舊版）回 null，由呼叫端退回本機牌組。 */
  private async cardsDoc(): Promise<CardsDoc | null> {
    try {
      const r = await fetch(url('data/cards.v1.json'));
      if (!r.ok) return null;
      return (await r.json()) as CardsDoc;
    } catch { return null; }
  }

  private download(name: string, text: string, mime: string) {
    const blob = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** 匯出全部記憶卡（TSV，可直接進 Anki）；取不到資料檔才退回本機牌組。 */
  private async exportRv() {
    const clean = (v: string) => v.replace(/[\t\r\n]+/g, ' ');
    const doc = await this.cardsDoc();
    if (doc) {
      const rows = ['front\tback\ttags', ...doc.cards.map((c) => `${clean(c.front)}\t${clean(c.back)}\t${c.tags.join(' ')}`)];
      this.download(`acu-nexus-cards-${doc.version}.txt`, rows.join('\n'), 'text/tab-separated-values;charset=utf-8');
      return;
    }
    const rows: string[] = ['front\tback\ttags'];
    for (const id of this.rvPool()) {
      const q = this.rvQuestion(id);
      if (!q) continue;
      const tag = id.startsWith('p:') ? t().rvTagMer : id.startsWith('x') ? t().rvTagEx : t().rvTagRx;
      rows.push(`${q.prompt.replace(/[\t\r\n]+/g, ' ')}\t${q.options[q.answer]}\tacu-nexus ${tag}`);
    }
    this.download(`acu-nexus-cards-${getLang()}.txt`, rows.join('\n'), 'text/tab-separated-values;charset=utf-8');
  }

  /** 匯出原始 JSON（給 Obsidian 或腳本用）。 */
  private async exportCardsJson() {
    const doc = await this.cardsDoc();
    if (!doc) return;
    this.download(`acu-nexus-cards-${doc.version}.json`, JSON.stringify(doc, null, 1), 'application/json');
  }

  /** 分區按鈕文字依語言填入；「全部」按鈕走 data-t 機制不在此處理。 */
  private relabelRegions() {
    const lang = getLang();
    this.panel.querySelectorAll<HTMLButtonElement>('.rbtn[data-region]').forEach((b) => {
      const code = b.dataset.region;
      if (!code) return;
      if (lang === 'en') { b.textContent = REGION_EN[code] || code; return; }
      const r = this.atlas.rulers.rulers.find((x) => x.region === code)!;
      b.textContent = lang === 'zh-Hant' ? toHant(r.region_zh) : r.region_zh;
    });
  }

  /** 套用分區篩選與按鈕 pressed 狀態，並依設定飛去放大。 */
  private applyRegion() {
    this.v.rulers.setRegion(this.region);
    this.panel.querySelectorAll<HTMLButtonElement>('.rbtn').forEach((b) =>
      b.setAttribute('aria-pressed', String((b.dataset.region || null) === this.region)));
    if (this.autoZoom && this.region) this.v.focusRegion(this.region);
  }

  // 搜索命中針方/自訂組合：等同點選該列，隔離顯示並聚焦
  private openRx(id: string) {
    this.groupSel = id;
    this.isolate = null;
    if (this.nearbyRadius) {
      this.nearbyRadius = 0;
      const sel = $<HTMLSelectElement>('select[data-nearby]', this.card);
      if (sel) sel.value = '0';
    }
    this.refresh();
    const codes = new Set(this.selectionCodes(this.groupSel));
    const idx = this.atlas.points.map((p, i) => (codes.has(p.code) ? i : -1)).filter((i) => i >= 0);
    this.v.focusIndices(idx);
    this.syncFaceFromCodes([...codes]);
    this.syncRxHash(id);
  }

  /** 針方的位址：貼給同門就能直達同一方、同一種亮法（#rx=RX-TB-018 或 #rx=RX-TB-018,mod）。 */
  private syncRxHash(id: string): boolean {
    const h = rxHashOf(id);
    if (!h) return false;
    if (location.hash !== h) history.replaceState(null, '', `${location.pathname}${location.search}${h}`);
    return true;
  }

  /** 由穴位卡跳到某方：設為當前選取、聚焦其穴，並把面板展開到該方。 */
  private openRxTab(id: string) {
    this.openRx(id);
    const exp = this.panel.querySelector<HTMLElement>(`[data-exp="${id}"]`);
    if (!exp) return;
    const row = exp.closest('.grp-row') as HTMLElement | null;
    const subs = row?.parentElement as HTMLElement | null;
    if (subs && subs.classList.contains('grp-subs')) {
      subs.hidden = false;
      const pExp = subs.parentElement?.querySelector(':scope > [data-exp]') as HTMLElement | null;
      pExp?.setAttribute('aria-expanded', 'true');
    }
    const det = row?.querySelector(':scope > ul') as HTMLElement | null;
    if (det) { det.hidden = false; exp.setAttribute('aria-expanded', 'true'); }
    row?.scrollIntoView({ block: 'center' });
  }

  // ---- 自訂組合編輯器 ----
  private addDraftCodes(codes: string[]) {
    this.draft = mergeCodes(this.draft, codes);
    this.renderDraft();
  }

  private addDraftFromInput() {
    const inp = $('.draft-point', this.panel) as HTMLInputElement;
    const hits = searchCodes(this.atlas, inp.value, 1);
    if (hits.length) { this.addDraftCodes([hits[0].code]); inp.value = ''; }
  }

  private renderDraft() {
    const list = $('.draft-list', this.panel);
    if (!this.draft.length) { list.innerHTML = `<li class="rx-na" data-t="customEmptyDraft"></li>`; return; }
    list.innerHTML = this.draft.map((c, i) =>
      `<li class="draft-chip"><button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button>` +
      `<button type="button" class="chip-rm" data-draft-rm="${i}" aria-label="×"></button></li>`).join('');
    this.fillGroupNames();
  }

  private renderCustomRows() {
    const list = $('.custom-list', this.panel);
    list.innerHTML = this.customRx.map((rx) =>
      `<li class="grp-row" data-rxcat="custom"><button type="button" class="grp-btn" data-grp="custom:${rx.id}">` +
      `<span data-cname="${rx.id}"></span><span class="mk">${rx.codes.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="custom:${rx.id}" aria-expanded="false"></button>` +
      `<ul class="grp-detail" hidden>${rx.codes.map((c) =>
        `<li><button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button></li>`).join('')}</ul>` +
      `<button type="button" class="rx-del" data-rm-custom="${rx.id}" data-t-aria="customDelete"></button></li>`).join('')
      || `<li class="rx-na" data-t="customEmptyDraft"></li>`;
    this.fillGroupNames();
  }

  private saveCustom() {
    const name = ($('.draft-name', this.panel) as HTMLInputElement).value.trim();
    if (!name || !this.draft.length) return;
    const rx: CustomRx = { id: newCustomId(), name, codes: [...this.draft] };
    this.customRx.push(rx);
    persistCustomRx(this.customRx);
    this.draft = [];
    ($('.draft-name', this.panel) as HTMLInputElement).value = '';
    this.renderDraft();
    this.renderCustomRows();
    this.openRx(`custom:${rx.id}`);
  }

  // 分組/針方選擇 id → 穴碼：rx: 走策展針方表，custom: 走本機自訂組合，其餘走特定穴表
  private selectionCodes(sel: string): string[] {
    if (sel === 'tb-fav') {
      // 收藏分組：把常用方的穴一起亮（點分組標題時走這裡，避免落到未知分組而炸掉）
      return [...new Set(this.rxFavs.flatMap((id) => {
        const r = TEXTBOOK_RX.find((x) => x.id === id);
        if (r) return [...r.main, ...r.adjunct];
        const n = NI_FORMULAS.find((x) => x.id === id);
        return n ? niCodes(n) : [];
      }))];
    }
    if (sel.startsWith('rx:')) return rxPoints(sel.slice(3));
    if (sel.startsWith('tb:')) {
      const r = TEXTBOOK_RX.find((x) => x.id === sel.slice(3));
      return r ? [...r.main, ...r.adjunct] : [];
    }
    if (sel.startsWith('tcm:')) {
      const r = tcmRxById(sel.slice(4));
      return r ? r.main : [];
    }
    if (sel.startsWith('ni:')) {
      const r = NI_FORMULAS.find((x) => `ni:${x.id}` === sel);
      return r ? niCodes(r) : [];
    }
    if (sel.startsWith('ni-sec:')) {
      const sec = sel.slice(7);
      return [...new Set(NI_FORMULAS.filter((r) => r.section === sec).flatMap(niCodes))];
    }
    if (sel.startsWith('tbmod:')) {
      const r = TEXTBOOK_RX.find((x) => x.id === sel.slice(6));
      return r ? [...new Set([...r.main, ...r.adjunct, ...this.tbModifyCodes(r)])] : [];
    }
    if (sel.startsWith('tb-dis:')) {
      const d = sel.slice(7);
      return TEXTBOOK_RX.filter((x) => x.disease === d).flatMap((x) => [...x.main, ...x.adjunct]);
    }
    if (sel.startsWith('tbn:')) {
      // 兼症列：把該病兼症的穴位一起亮
      const n = TEXTBOOK_NOTES.find((x) => `tbn:${x.disease}` === sel);
      return n ? [...new Set(n.adjuncts.flatMap((a) => a.codes))] : [];
    }
    if (sel.startsWith('custom:')) return this.customRx.find((r) => r.id === sel.slice(7))?.codes ?? [];
    const codes = codesOfSelection(sel);
    if (!codes.length && !['shu', 'firsts', 'lasts', 'endpoints'].includes(sel)) {
      console.warn('[group] 未知分組 id', sel);
    }
    return codes;
  }

  // ---- 人工標註（V1-3：單穴編輯＋參考點距離＋透針＋刪除）----
  /** 開始／停止新增標註；種類取自下拉選單（單穴或透針）。 */
  private startAnno(kind?: 'point' | 'through' | 'ref' | 'lineage') {
    const pick = $<HTMLSelectElement>('[data-anno-kind]', this.panel)?.value as 'point' | 'through' | 'ref' | 'lineage' | undefined;
    const start: 'point' | 'through' | 'ref' | 'lineage' = kind ?? pick ?? 'point';
    const next: 'off' | 'point' | 'through' | 'ref' | 'lineage' = this.annoMode !== 'off' && !kind ? 'off' : start;
    this.annoMode = next;
    const btn = $<HTMLElement>('[data-anno-start]', this.panel);
    if (btn) {
      const key = next === 'off' ? 'annoStart' : 'annoStop';
      btn.setAttribute('aria-pressed', String(next !== 'off'));
      btn.dataset.t = key;
      btn.textContent = t()[key];
    }
    const annotating = next === 'point' || next === 'ref' || next === 'through' || next === 'lineage';
    this.v.canvas.classList.toggle('anno-mode', next === 'point' || next === 'ref' || next === 'lineage');
    if (next === 'off') this.annoSel = null;
    if (annotating) {
      const wasSel = this.sel;
      this.select(null); this.setHover(-1);
      // 進入標註先對正視角，避免斜看落點
      if (this.partSel) this.v.focusPart(this.partSel.id, this.partSel.side, this.partFace);
      else if (wasSel) this.v.focusPoint(wasSel, 520);
    }
    if (next === 'point' || next === 'lineage') this.v.canvas.focus?.();
    this.renderAnnos();
  }

  private addAnnoPoint(pos: THREE.Vector3, tag?: 'ref', lineageMode = false) {
    const now = Date.now();
    const side: AnnoSide = pos.x >= 0 ? 'L' : 'R';
    const base: AnnoPoint = {
      id: newAnnoId(),
      kind: 'point',
      ...(tag ? { tag } : {}),
      name: tag === 'ref'
        ? `${t().annoModeRef} ${this.annoDoc.points.filter((x) => x.tag === 'ref').length + 1}`
        : lineageMode
          ? `${t().annoLineagePoint} ${this.annoDoc.points.length + 1}`
          : `${t().annoUnnamed} ${this.annoDoc.points.length + 1}`,
      side,
      pos: [pos.x, pos.y, pos.z],
      refs: [],
      note: '',
      source: '',
      hidden: false,
      origin: 'personal',
      createdAt: now,
      updatedAt: now,
    };
    const makePair = this.annoBilateral && !tag;
    if (makePair) {
      const pairId = newAnnoId();
      base.pairId = pairId;
      const mate: AnnoPoint = {
        ...base,
        id: newAnnoId(),
        pairId,
        side: mirrorSide(side),
        pos: [-pos.x, pos.y, pos.z],
      };
      this.annoDoc.points.push(base, mate);
    } else {
      this.annoDoc.points.push(base);
    }
    this.annoSel = base.id; // 落點後直接開編輯卡，逼使用者命名
    this.annoFilter = 'all'; // 新點尚未歸派，篩選先放回全部，否則剛落的點看不到
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  /** 由清單／搜尋框點選人工標註：選中並把相機飛到該座標。 */
  /** 教材針方裡的奇穴：站內有落點者標記 has3d（可點），沒有者維持灰字唯讀。 */
  private syncTbExtra() {
    this.fillTbModify();   // 先重切加減句，讓新產生的奇穴標籤一起被下面標記
    const codes = new Set(this.annoDoc.points.filter((p) => p.code).map((p) => p.code!));
    const names = this.annoDoc.points.map((p) => foldZh(p.name));
    this.panel.querySelectorAll<HTMLButtonElement>('.rx-ex-btn[data-ex]').forEach((el) => {
      const nm = el.dataset.exname ?? '';
      const ok = codes.has(el.dataset.ex!) || (!!nm && names.some((n) => n.includes(foldZh(nm))));
      el.classList.toggle('has3d', ok);
      el.disabled = !ok;
    });
  }

  /** 重填常用方清單（只動這一段，不重建整個面板，避免折疊狀態被重置）。 */
  private renderFavList() {
    const grp = this.panel.querySelector<HTMLElement>('[data-fav-grp]');
    const subs = this.panel.querySelector<HTMLElement>('[data-fav-subs]');
    if (!grp || !subs) return;
    const lang = getLang();
    const rows = this.rxFavs
      .map((id) => {
        const t = TEXTBOOK_RX.find((r) => r.id === id);
        if (t) return { id, prefix: 'tb', title: rxTitle(t, TEXTBOOK_RX.indexOf(t)), page: t.page };
        const n = NI_FORMULAS.find((r) => r.id === id);
        if (n) return { id, prefix: 'ni', title: n.condition, page: n.page };
        return null;
      })
      .filter((x): x is { id: string; prefix: string; title: string; page: string } => !!x)
      .map((r) =>
        // 與搜尋結果、穴位卡同一種 id 格式（tb:/ni: 前綴），openRxTab 才認得
        `<li><button type="button" class="link-btn fav-open" data-fav-open="${r.prefix}:${esc(r.id)}">` +
        `${esc(zhDisplay(r.title, lang))}<span class="mk">${esc(r.page)}</span></button></li>`);
    grp.hidden = rows.length === 0;
    const c = grp.querySelector('[data-fav-count]');
    if (c) c.textContent = String(rows.length);
    subs.innerHTML = rows.join('');
  }

  /** 把一方轉成純文字（病名／證型、主穴、配穴、加減、頁碼）並複製；按鈕短暫顯示「已複製」。 */
  private copyRxText(btn: HTMLElement) {
    const r = TEXTBOOK_RX.find((x) => x.id === btn.dataset.copyRx);
    if (!r) { this.copyNiText(btn); return; }
    const lang = getLang();
    const zh = (s: string) => zhDisplay(s, lang);
    const s = t();
    const names = (codes: string[], extras: { name: string; code: string }[]) => {
      const n = [
        ...codes.map((c) => {
          const p = this.atlas.points.find((q) => q.code === c);
          return p ? zh(p.name_zh) : c;
        }),
        ...extras.map((e) => zh(e.name)),
      ];
      return n.length ? n.join('、') : s.rxIdxNone;
    };
    const head = [zh(r.disease), zh(r.pattern)].filter(Boolean).join(' · ');
    const lines = [
      `【${head}】`,
      `${s.rxTbMain}：${names(r.main, r.mainExtra)}`,
      r.adjunct.length + r.adjunctExtra.length ? `${s.rxTbAdjunct}：${names(r.adjunct, r.adjunctExtra)}` : '',
      r.modify ? `${s.rxTbModify}：${zh(r.modify)}` : '',
      `${s.rxTbPage} ${r.page}`,
      rxUrlOf(SITE_URL, r.id, false),
    ].filter(Boolean);
    const text = lines.join('\n');
    const done = () => {
      const old = btn.textContent;
      btn.textContent = s.rxTbCopied;
      btn.classList.add('is-done');
      setTimeout(() => { btn.textContent = old; btn.classList.remove('is-done'); }, 1400);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done));
    } else {
      this.copyFallback(text, done);
    }
  }

  /** 倪師針方轉純文字：病症、分支取穴、課堂說明、出處頁、深連結。 */
  private copyNiText(btn: HTMLElement) {
    const r = NI_FORMULAS.find((x) => x.id === btn.dataset.copyRx);
    if (!r) return;
    const lang = getLang();
    const zh = (x: string) => zhDisplay(x, lang);
    const s = t();
    const nm = (code: string) => {
      const p = this.atlas.points.find((q) => q.code === code);
      return p ? zh(p.name_zh) : code;
    };
    const pts = r.branches
      .map((b) => `${b.when ? `${zh(b.when)}：` : ''}${b.codes.map(nm).join('、')}`)
      .join('；');
    const extras = r.extra.map((e) => zh(e.name)).join('、');
    const lines = [
      `【${zh(r.condition)}】`,
      `${s.niMain}：${pts}${extras ? `（${extras}）` : ''}`,
      r.note ? `${s.niNote}${zh(r.note)}` : '',
      `${s.niRef} ${r.ref} · ${s.rxTbPage} ${r.page}`,
      rxUrlOf(SITE_URL, r.id, false),
    ].filter(Boolean);
    const text = lines.join('\n');
    const done = () => {
      const old = btn.textContent;
      btn.textContent = s.rxTbCopied;
      btn.classList.add('is-done');
      setTimeout(() => { btn.textContent = old; btn.classList.remove('is-done'); }, 1400);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done));
    } else {
      this.copyFallback(text, done);
    }
  }

  /** 只複製該方的深連結（保留目前是否連加減一起亮）。 */
  private copyRxLink(btn: HTMLElement) {
    const id = btn.dataset.linkRx!;
    const text = rxUrlOf(SITE_URL, id, this.groupSel === `tbmod:${id}`);
    const s = t();
    const done = () => {
      const old = btn.textContent;
      btn.textContent = s.rxTbLinkCopied;
      btn.classList.add('is-done');
      setTimeout(() => { btn.textContent = old; btn.classList.remove('is-done'); }, 1400);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done));
    } else {
      this.copyFallback(text, done);
    }
  }

  /** 非安全上下文（http）沒有 clipboard API 時的退路。 */
  private copyFallback(text: string, done: () => void) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch { /* 完全不支援就只留在畫面 */ }
    ta.remove();
  }

  private pickAnno(id: string) {
    const p = this.annoDoc.points.find((x) => x.id === id);
    if (!p) return;
    this.annoSel = id;
    this.renderAnnos();
    this.v.focusAnnoPoint(new THREE.Vector3(...p.pos));
    this.search?.close();
  }

  /**
   * 一次顯示一個奇穴組的全部落點：八邪八點、十宣十點、夾脊十七對。
   * 只留這一組在畫面上，並把整組框進視野；再按「顯示全部」或跳別的穴就解除。
   */
  private showExtraGroup(code: string) {
    const pts = this.annoDoc.points.filter((p) => p.code === code && !p.hidden);
    if (!pts.length) return;
    const base = pts[0].name.split(/[·・]/)[0].replace(/[左右]$/, '');
    this.annoGroup = code;
    this.annoSel = null;
    this.renderAnnos();
    // 取景：左右雙側組只框一側（另一側的點仍亮著），否則整組跨身會退到全身距離
    const left = pts.filter((p) => p.side === 'L');
    this.framePoints(left.length ? left : pts);
    this.showAnnoMsg(`${base}（${pts.length}）`);
    this.search?.close();
  }

  /** 把某個教材分區的奇穴整體框進視野；左右雙側只框一側，背面自動轉背面。 */
  private frameExtraBlock(block: string) {
    const pts = this.annoDoc.points.filter((p) => p.block === block && !p.hidden);
    if (!pts.length) return;
    const left = pts.filter((p) => p.side === 'L');
    this.framePoints(left.length ? left : pts);
  }

  /** 共用取景：包圍盒取景＋用點的平均法線決定從哪一面看。 */
  private framePoints(scope: { pos: [number, number, number] }[], opts: { margin?: number; minDist?: number; minSpan?: number; dirOf?: number } = {}) {
    if (!scope.length) return;
    const box = new THREE.Box3();
    for (const p of scope) box.expandByPoint(new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2]));
    const size = box.getSize(new THREE.Vector3());
    const grow = Math.max(0, (opts.minSpan ?? 200) - Math.max(size.x, size.y, size.z)) / 2;
    if (grow > 0) box.expandByScalar(grow);
    let nx = 0, ny = 0, nz = 0, n = 0;
    // dirOf 有值就只認那一點的法線：針方的起點在足內側，由它決定從哪一面看，
    // 腳跟的法線朝後，混進來會把鏡頭拉到腳後面去，只看得到足跟。
    const src = opts.dirOf === undefined ? scope : [scope[Math.min(opts.dirOf, scope.length - 1)]];
    for (const p of src) {
      const no = this.v.body.normalAt(new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2]));
      if (no) { nx += no.x; ny += no.y; nz += no.z; n++; }
    }
    const dir = n ? new THREE.Vector3(nx / n, ny / n, nz / n) : undefined;
    this.v.focusBox(box, { margin: opts.margin ?? 1.6, minDist: opts.minDist ?? 380, ...(dir ? { dir } : {}) });
  }

  /** 點區域標註：把整塊區域框進畫面（夾脊帶這種長條會退到看得見全帶）。 */
  private focusArea(i: number) {
    const areas = (this.annoDoc.areas ?? []).filter((a) => !a.hidden);
    const a = areas[i];
    if (!a) return;
    this.v.focusArea(a.pts.map((p) => [p[0], p[1], p[2]] as [number, number, number]));
    this.showAnnoMsg(a.name);
  }

  /** 端點名稱：既有穴碼顯示「碼 穴名」，自訂單穴顯示其名稱。 */
  private epLabel(ep: AnnoEndpoint): string {
    if (ep.annoId) {
      const p = this.annoDoc.points.find((x) => x.id === ep.annoId);
      return p ? (p.tag === 'ref' ? `${t().annoModeRef}-${p.name}` : p.name) : '?';
    }
    const c = (ep.code ?? '').toUpperCase();
    const hit = this.atlas.codes.find((x) => x.code.toUpperCase() === c);
    return hit ? `${hit.code} ${hit.zh}` : c;
  }

  /** 解析使用者輸入：穴碼／穴名（容繁體）／@自訂單穴名。 */
  private parseEp(text: string): AnnoEndpoint | null {
    const s = text.trim();
    if (!s) return null;
    if (s.startsWith('@')) {
      const ap = this.annoDoc.points.find((p) => p.name === s.slice(1).trim());
      return ap ? { annoId: ap.id } : null;
    }
    const norm = s.replace(/[\s\u3000]/g, '');
    const byCode = this.atlas.codes.find((x) => x.code.toUpperCase() === norm.toUpperCase());
    if (byCode) return { code: byCode.code };
    const fold = foldZh(s);
    const byName = this.atlas.codes.find((x) => x.zh === fold) ?? this.atlas.codes.find((x) => x.zh === s)
      ?? this.atlas.codes.find((x) => fold.length >= 2 && x.zh.includes(fold));
    if (byName) return { code: byName.code };
    const ap = this.annoDoc.points.find((p) => p.name === s);
    return ap ? { annoId: ap.id } : null;
  }

  /** 端點的世界座標：自訂單穴取存檔座標，既有穴碼依側別取 L／M／R。 */
  private endPos(ep: AnnoEndpoint, side?: AnnoSide): [number, number, number] | null {
    if (ep.annoId) return this.annoDoc.points.find((p) => p.id === ep.annoId)?.pos ?? null;
    if (!ep.code) return null;
    const c = ep.code.toUpperCase();
    const order = side === 'R' ? ['R', 'M', 'L'] : ['L', 'M', 'R'];
    for (const k of order) { const p = this.atlas.byId.get(`${c}_${k}`); if (p) return p.pos; }
    return null;
  }

  private renderAnnos() {
    this.renderAnnoBody();
    this.syncAnnoScene();
    this.relabelAnnoCount();
  }

  private syncAnnoScene() {
    // 新中醫針方：畫面上只留這一方（進針點、腳跟、透針線、起針區），不混奇穴與自建標註
    if (this.tcmId) {
      const ov = this.tcmOverlay();
      this.v.annoMarkers.set(ov ? ov.markers : []);
      this.v.annoLinks.set(ov ? ov.links : []);
      this.v.annoAreas.set(ov ? ov.areas : []);
      this.v.requestRender();
      return;
    }
    const colorByKey = new Map<string, THREE.Color>();
    let slot = 0;
    // 面板的門派篩選同時決定 3D 顯隱：不符篩選的點與其透針連線一起收起來。
    const visible = new Set(
      this.annoDoc.points
        .filter((p) => !p.hidden && pointMatchesFilter(p, this.annoFilter))
        .filter((p) => !this.annoGroup || p.code === this.annoGroup)
        .filter((p) => !this.annoBlock || p.block === this.annoBlock)
        .map((p) => p.id),
    );
    this.v.annoMarkers.set(this.annoDoc.points.filter((p) => visible.has(p.id)).map((p) => {
      // 已歸門派者用該門派色（雙側兩點同色）；未歸派沿用 V1 的配對配色。
      const linHex = pointLineageColor(this.annoDoc, p);
      if (linHex) {
        const colors = pointLineageColors(this.annoDoc, p);
        const rest = colors.slice(1).map((h) => new THREE.Color(h));
        return { pos: p.pos, color: new THREE.Color(linHex), ...(rest.length ? { more: rest } : {}), ring: true, size: 1.12 };
      }
      const key = p.pairId ?? p.id;
      let color = colorByKey.get(key);
      if (!color) { color = new THREE.Color(ANNO_COLORS[slot++ % ANNO_COLORS.length]); colorByKey.set(key, color); }
      return { pos: p.pos, color };
    }));
    const links: { a: [number, number, number]; b: [number, number, number] }[] = [];
    const off = (p: [number, number, number]): [number, number, number] => {
      const n = this.v.body.normalAt(new THREE.Vector3(p[0], p[1], p[2]));
      return n ? [p[0] + n.x * 4, p[1] + n.y * 4, p[2] + n.z * 4] : p;
    };
    for (const x of this.annoDoc.throughs) {
      if (x.hidden) continue;
      // 端點是自訂穴時，該穴被篩掉或隱藏就不畫這條線；端點是正經穴則永遠可見。
      if (x.from.annoId && !visible.has(x.from.annoId)) continue;
      if (x.to.annoId && !visible.has(x.to.annoId)) continue;
      const a = this.endPos(x.from), b = this.endPos(x.to);
      if (a && b) links.push({ a: off(a), b: off(b) });
    }
    this.v.annoLinks.set(links);
    // 區域標註：貼上皮膚再沿法線抬起 2.5 mm，避免與體表 z-fighting
    const lift = (p: Vec3): [number, number, number] => {
      const n = this.v.body.normalAt(new THREE.Vector3(p[0], p[1], p[2]));
      return n ? [p[0] + n.x * 2.5, p[1] + n.y * 2.5, p[2] + n.z * 2.5] : [p[0], p[1], p[2]];
    };
    this.v.annoAreas.set((this.annoDoc.areas ?? []).filter((a) => !a.hidden).map((a) => ({
      shape: a.shape,
      pts: a.pts.map(lift),
      ...(a.width ? { width: a.width } : {}),
      ...(a.color ? { color: a.color } : {}),
    })));
    this.v.requestRender();
  }

  private renderAnnoBody() {
    const body = $<HTMLElement>('[data-anno-body]', this.panel);
    if (!body) return;
    const s = t();
    const hint = $<HTMLElement>('[data-anno-hint]', this.panel);
    if (hint) hint.textContent = this.annoMode === 'ref' ? s.annoHintRef : this.annoMode === 'point' ? s.annoHintPoint : this.annoMode === 'through' ? s.annoHintThrough : this.annoMode === 'lineage' ? s.annoHintLineage : s.annoHint;
    const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    if (!this.atlasDlCache) {
      this.atlasDlCache = this.atlas.codes.map((c) => `<option value="${c.code}">${esc(c.zh)}</option>`).join('');
    }
    const dl = this.atlasDlCache
      + this.annoDoc.points.map((p) => `<option value="@${esc(p.name)}">${esc(p.name)}</option>`).join('');
    const del = (id: string) => `<button type="button" class="anno-del" data-anno-del="${id}" aria-label="${esc(s.annoDelete)}">×</button>`;
    const row = (id: string, label: string, sub: string) =>
      `<li class="anno-row"><button type="button" class="anno-name" data-anno-pick="${id}" aria-pressed="${this.annoSel === id}">` +
      `<span>${esc(label)}</span>${sub ? `<span class="anno-side">${esc(sub)}</span>` : ''}</button>${del(id)}</li>`;

    // 門派篩選：只影響單穴列表；3D 顯隱留給下一段。門派被刪後自動回退到全部。
    this.annoFilter = normalizeFilter(this.annoDoc, this.annoFilter);
    const noneCount = this.annoDoc.points.filter((p) => !pointLineages(p).length).length;
    const opt = (v: string, label: string, n: number) =>
      `<option value="${esc(v)}"${this.annoFilter === v ? ' selected' : ''}>${esc(label)} (${n})</option>`;
    const filterSel = `<div class="anno-lbl">${esc(s.annoLineageFilter)}</div>` +
      `<select class="anno-filter" data-lin-filter aria-label="${esc(s.annoLineageFilter)}">` +
      opt('all', s.annoFilterAll, this.annoDoc.points.length) +
      opt('none', s.annoLineageNone, noneCount) +
      this.annoDoc.lineages.map((l) => opt(l.id, l.name, countPointsInLineage(this.annoDoc.points, l.id))).join('') +
      `</select>`;

    // 分區鈕與門派篩選可疊加：先看門派，再看教材分區
    const blockPts = this.annoDoc.points.filter((p) => !!p.block);
    const blockBtns = blockPts.length
      ? (() => {
        const labelOf: Record<string, string> = {
          head_neck: s.blockHeadNeck, chest_abdomen: s.blockChestAbdomen,
          back: s.blockBack, upper_limb: s.blockUpperLimb, lower_limb: s.blockLowerLimb,
        };
        const order: Array<[string | null, string]> = [
          [null, s.blockAll], ...EXTRA_BLOCKS.map((b) => [b, labelOf[b]] as [string, string]),
        ];
        const nOf = (k: string | null) => (k ? blockPts.filter((p) => p.block === k).length : blockPts.length);
        return `<div class="anno-lbl">${esc(s.blockTitle)}</div><div class="blk-row">` +
          order.map(([k, label]) =>
            `<button type="button" class="blk-btn${this.annoBlock === k ? ' on' : ''}" data-anno-block="${k ?? ''}" ` +
            `aria-pressed="${this.annoBlock === k}">${esc(label)}<i>${nOf(k)}</i></button>`).join('') + '</div>';
      })()
      : '';
    const visible = filterPoints(this.annoDoc, this.annoFilter)
      .filter((p) => !this.annoBlock || p.block === this.annoBlock);
    const ptRows = visible.length
      ? visible.map((p) => row(p.id, p.tag === 'ref' ? `${s.annoModeRef}-${p.name}` : p.name, p.pairId ? `${p.side}+${mirrorSide(p.side)}` : p.side)).join('')
      : `<li class="anno-empty">${esc(this.annoDoc.points.length ? s.annoFilterEmpty : s.annoEmpty)}</li>`;

    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    let card = '';
    if (sel) {
      const refs = sel.refs.length ? sel.refs.map((r, i) => {
        const pos = this.endPos(r, sel.side);
        const mm = pos ? distMm(sel.pos, pos) : null;
        const d = mm ? `${mm.toFixed(1)} mm ≈ ${mmToCun(mm)} ${s.annoCun}` : '—';
        return `<div class="anno-ref"><span class="anno-refname">${esc(this.epLabel(r))}</span>` +
          `<span class="anno-dist">${d}</span>` +
          `<button type="button" class="anno-del" data-anno-ref-rm="${i}" aria-label="${esc(s.annoDelete)}">×</button></div>`;
      }).join('') : `<div class="anno-empty">${esc(s.annoRefPick)}</div>`;
      const sides: AnnoSide[] = ['L', 'R', 'M'];
      // 範本穴唯讀：欄位全部 disabled，刪除位置換成說明，避免看起來像壞掉。
      const ro = isPointReadOnly(sel);
      const dis = ro ? ' disabled' : '';
      const owned = pointLineages(sel);
      const showLineage = this.annoMode === 'lineage' || owned.length > 0 || !!sel.code;
      // 多派：已掛的門派做成可移除的小標籤，剩一個「＋ 門派」下拉往上加。
      const linChips = owned.length
        ? owned.map((id) => {
            const l = lineageById(this.annoDoc, id);
            if (!l) return '';
            return `<span class="lin-chip"><i class="lin-dot" style="background:${esc(lineageColor(this.annoDoc, id))}"></i>` +
              `<span>${esc(l.name)}</span>` +
              `${ro ? '' : `<button type="button" class="lin-chip-x" data-anno-lin-rm="${esc(id)}" aria-label="${esc(s.annoDelete)}">×</button>`}</span>`;
          }).join('')
        : `<span class="lin-none">${esc(s.annoLineageNone)}</span>`;
      const addable = this.annoDoc.lineages.filter((l) => !owned.includes(l.id));
      const lineageRow = showLineage
        ? `<div class="anno-lin-row"><span class="anno-lbl">${esc(s.annoLineage)}</span><div class="lin-chips">${linChips}` +
          `${!ro && addable.length ? `<select class="lin-chip-add" data-anno-lin-add aria-label="${esc(s.annoLineage)}">` +
            `<option value="">${esc(s.annoLineageTagAdd)}</option>` +
            addable.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('') +
            `</select>` : ''}</div></div>` +
          `<label><span>${esc(s.annoCode)}</span><input type="text" data-anno-field="code" value="${esc(sel.code ?? '')}" placeholder="WX1" autocomplete="off"${dis}></label>`
        : '';
      const exLoc = sel.origin === 'builtin' && sel.grp ? this.extraLoc.get(sel.grp)?.loc : undefined;
      const locRow = exLoc ? `<p class="anno-loc"><span class="anno-lbl">${esc(s.annoLoc)}</span>${esc(exLoc)}</p>` : '';
      const grpRow = `<label><span>${esc(s.annoGroup)}</span><input type="text" data-anno-field="grp" value="${esc(sel.grp ?? '')}" autocomplete="off"${dis}></label>` +
        `<label><span>${esc(s.annoInd)}</span><input type="text" data-anno-field="ind" value="${esc(sel.ind ?? '')}" autocomplete="off"${dis}></label>`;
      const tools = ro ? '' : `<div class="b-row anno-tools">` +
        `<button type="button" class="btn" data-anno-move="${sel.id}">${esc(this.annoMoveId === sel.id ? s.annoMoveCancel : s.annoMove)}</button>` +
        `${sel.side !== 'M' && !sel.pairId ? `<button type="button" class="btn" data-anno-mirror="${sel.id}">${esc(s.annoMirror)}</button>` : ''}` +
        `</div>`;
      const doomed = this.annoDelArmed === sel.id;
      const delRow = ro
        ? `<div class="anno-ro"><span class="lin-ro">${esc(s.annoReadonly)}</span>` +
          `<p class="anno-dist-note">${esc(s.annoReadonlyWhy)}</p></div>`
        : `<div class="b-row"><button type="button" class="btn anno-danger${doomed ? ' is-armed' : ''}" data-anno-del="${sel.id}">` +
          `${esc(doomed ? s.annoDelConfirm : s.annoDelete)}</button></div>`;
      card = `<div class="anno-card${ro ? ' is-ro' : ''}">` +
        `<label><span>${esc(s.annoName)}</span><input type="text" data-anno-field="name" value="${esc(sel.name)}" autocomplete="off"${dis}></label>` +
        lineageRow + grpRow + locRow +
        `<label><span>${esc(s.annoSide)}</span><select data-anno-field="side"${dis}>` +
        sides.map((v) => `<option value="${v}"${sel.side === v ? ' selected' : ''}>${v}</option>`).join('') + `</select></label>` +
        tools +
        `<div class="anno-refs"><span class="anno-lbl">${esc(s.annoRef)}</span>${refs}` +
        `<span class="anno-dist-note">${esc(s.annoDistNote)}</span></div>` +
        `<div class="b-row"><input type="text" data-anno-ref-input list="anno-ep-dl" placeholder="${esc(s.annoRefPick)}" autocomplete="off"${dis}>` +
        `<button type="button" class="btn" data-anno-ref-add${dis}>${esc(s.annoAddRef)}</button></div>` +
        `<label><span>${esc(s.annoNote)}</span><input type="text" data-anno-field="note" value="${esc(sel.note)}" autocomplete="off"${dis}></label>` +
        `<label><span>${esc(s.annoSource)}</span><input type="text" data-anno-field="source" value="${esc(sel.source)}" autocomplete="off"${dis}></label>` +
        delRow +
        `</div>`;
    }

    const thrRows = this.annoDoc.throughs.length
      ? this.annoDoc.throughs.map((x) => row(x.id, `${this.epLabel(x.from)} → ${this.epLabel(x.to)}`, '')).join('')
      : `<li class="anno-empty">${esc(s.annoEmpty)}</li>`;

    const form = this.annoMode === 'through' ? `<div class="anno-card">` +
      `<label><span>${esc(s.annoFrom)}</span><input type="text" data-anno-from list="anno-ep-dl" value="${esc(this.annoFromText)}" autocomplete="off"></label>` +
      `<label><span>${esc(s.annoTo)}</span><input type="text" data-anno-to list="anno-ep-dl" value="${esc(this.annoToText)}" autocomplete="off"></label>` +
      `<div class="b-row"><button type="button" class="btn primary" data-anno-thr-save>${esc(s.annoSaveThrough)}</button></div></div>` : '';

    // 門派管理：名稱行內改名、色點、使用計數；內建範本唯讀，不給改色與刪除。
    const linRows = this.annoDoc.lineages.length
      ? this.annoDoc.lineages.map((l) => {
          const ro = isLineageReadOnly(l);
          const used = countPointsInLineage(this.annoDoc.points, l.id);
          const color = l.color ?? LINEAGE_FALLBACK_COLOR;
          return `<li class="anno-lin-row${ro ? ' is-ro' : ''}">` +
            `<span class="lin-dot" style="background:${esc(color)}"></span>` +
            `<input class="lin-name" type="text" data-lin-name="${esc(l.id)}" value="${esc(l.name)}"` +
            `${ro ? ' readonly' : ''} aria-label="${esc(s.annoLineage)}" autocomplete="off">` +
            `<span class="lin-use" title="${esc(s.annoModeLineage)}">${used}</span>` +
            (ro
              ? `<span class="lin-ro" title="${esc(s.annoLineageReadonly)}">${esc(s.annoLineageROBadge)}</span>`
              : `<input class="lin-color" type="color" data-lin-color="${esc(l.id)}" value="${esc(color)}" aria-label="${esc(s.annoLineageColor)}">` +
                `<button type="button" class="anno-del${this.linArmedFor === l.id ? ' is-armed' : ''}" data-lin-del="${esc(l.id)}"` +
                ` aria-label="${esc(s.annoLineageDelete)}" title="${esc(this.linArmedFor === l.id ? s.annoLineageConfirm : s.annoLineageDelete)}">×</button>`) +
            `</li>`;
        }).join('')
      : `<li class="anno-empty">${esc(s.annoLineageEmpty)}</li>`;
    const freeColor = LINEAGE_COLORS.find((c) => !this.annoDoc.lineages.some((l) => l.color === c)) ?? LINEAGE_COLORS[0];
    const linBlock = `<div class="anno-lin" data-anno-lin><div class="anno-lbl">${esc(s.annoLineageManage)}</div>` +
      `<ul class="anno-list">${linRows}</ul>` +
      `<div class="b-row lin-new"><input type="text" data-lin-new placeholder="${esc(s.annoLineageNewPh)}" autocomplete="off">` +
      `<input class="lin-color" type="color" data-lin-new-color value="${esc(freeColor)}" aria-label="${esc(s.annoLineageColor)}">` +
      `<button type="button" class="btn" data-lin-add>${esc(s.annoLineageAdd)}</button></div></div>`;

    body.innerHTML = `<datalist id="anno-ep-dl">${dl}</datalist>` +
      blockBtns +
      linBlock +
      filterSel +
      `<p class="anno-legend"><span class="lg-disc"></span>${esc(s.annoLegendDisc)}` +
      `<span class="lg-ring"></span>${esc(s.annoLegendRing)}</p>` +
      `<div class="anno-lbl">${esc(s.annoModePoint)}</div><ul class="anno-list">${ptRows}</ul>${card}` +
      `<div class="anno-lbl">${esc(s.annoModeThrough)}</div><ul class="anno-list">${thrRows}</ul>${form}` +
      `<div class="b-row anno-purge"><input type="text" data-anno-purge placeholder="${esc(s.annoPurge)}" autocomplete="off">` +
      `<button type="button" class="btn" data-anno-purge-go>${esc(s.annoDelete)}</button></div>` +
      `<div class="b-row anno-xfer"><button type="button" class="btn" data-anno-export>${esc(s.annoExport)}</button>` +
      `<button type="button" class="btn" data-anno-import>${esc(s.annoImport)}</button>` +
      `<input type="file" accept="application/json,.json" data-anno-file hidden></div>` +
      `<div class="anno-batch"><div class="anno-lbl">${esc(s.annoBatch)}</div>` +
      `<textarea data-anno-batch rows="3" placeholder="${esc(s.annoBatchPh)}" spellcheck="false">${esc(this.batchText)}</textarea>` +
      `<div class="b-row"><button type="button" class="btn primary" data-anno-batch-go>${esc(s.annoBatchGo)}</button>` +
      `<button type="button" class="btn" data-anno-mirror-all>${esc(s.annoMirrorAll)}</button></div>` +
      `<p class="anno-dist-note">${esc(s.annoBatchHint)}</p></div>` +
      (this.pendingImport ? `<div class="anno-imp"><span class="anno-imp-ask">${esc(s.annoImportAsk)}</span>` +
        `<div class="b-row"><button type="button" class="btn primary" data-anno-imp-append>${esc(s.annoImportAppend)}</button>` +
        `<button type="button" class="btn" data-anno-imp-over>${esc(s.annoImportOverwrite)}</button>` +
        `<button type="button" class="btn" data-anno-imp-cancel>${esc(s.annoImportCancel)}</button></div></div>` : '');
  }

  private bindAnno() {
    const sec = $<HTMLElement>('.anno-sec', this.panel);
    sec.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(
        '[data-anno-start],[data-anno-pick],[data-anno-del],[data-anno-lin-rm],[data-anno-ref-add],[data-anno-ref-rm],[data-anno-thr-save],[data-anno-purge-go],[data-anno-export],[data-anno-import],[data-anno-imp-append],[data-anno-imp-over],[data-anno-imp-cancel],[data-lin-add],[data-lin-del],[data-anno-batch-go],[data-anno-move],[data-anno-mirror],[data-anno-mirror-all]');
      if (!el) return;
      const d = el.dataset;
      if (d.annoStart !== undefined) this.startAnno();
      else if (d.annoExport !== undefined) this.exportAnnos();
      else if (d.annoImport !== undefined) $<HTMLInputElement>('[data-anno-file]', this.panel)?.click();
      else if (d.annoImpAppend !== undefined) this.applyImport('append');
      else if (d.annoImpOver !== undefined) this.applyImport('overwrite');
      else if (d.annoImpCancel !== undefined) { this.pendingImport = null; this.renderAnnos(); this.showAnnoMsg(''); }
      else if (d.annoPurgeGo !== undefined) this.purgeByPrefix();
      else if (d.annoPick) {
        if (this.annoSel === d.annoPick) { this.annoSel = null; this.renderAnnos(); }
        else this.pickAnno(d.annoPick);
      }
      else if (d.annoDel) this.deleteAnno(d.annoDel);
      else if (d.annoLinRm) this.removePointLineage(d.annoLinRm);
      else if (d.annoRefRm) this.removeRef(+d.annoRefRm);
      else if (d.annoRefAdd !== undefined) this.addRef();
      else if (d.annoThrSave !== undefined) this.addThrough();
      else if (d.annoBatchGo !== undefined) this.importBatch();
      else if (d.annoMove) this.toggleMove(d.annoMove);
      else if (d.annoMirror) this.makeMate(d.annoMirror);
      else if (d.annoMirrorAll !== undefined) this.mirrorAll();
      else if (d.linAdd !== undefined) this.addLineage();
      else if (d.linDel) this.removeLineage(d.linDel);
    });
    sec.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.matches('[data-anno-field="name"]')) this.patchPoint({ name: el.value }, true);
      else if (el.matches('[data-anno-field="note"]')) this.patchPoint({ note: el.value }, true);
      else if (el.matches('[data-anno-field="source"]')) this.patchPoint({ source: el.value }, true);
      else if (el.matches('[data-anno-field="code"]')) this.patchPoint({ code: el.value.trim() }, true);
      else if (el.matches('[data-anno-field="grp"]')) this.patchPoint({ grp: el.value.trim() }, true);
      else if (el.matches('[data-anno-field="ind"]')) this.patchPoint({ ind: el.value.trim() }, true);
      else if (el.matches('[data-anno-batch]')) this.batchText = el.value;
      else if (el.matches('[data-anno-from]')) this.annoFromText = el.value;
      else if (el.matches('[data-anno-to]')) this.annoToText = el.value;
    });
    sec.addEventListener('change', (e) => {
      const el = e.target as HTMLSelectElement;
      if (el.matches('[data-anno-file]')) this.readAnnoFile(el as unknown as HTMLInputElement);
      else if (el.matches('[data-anno-bilateral]')) this.annoBilateral = (el as unknown as HTMLInputElement).checked;
      else if (el.matches('[data-anno-field="side"]')) this.patchPoint({ side: el.value as AnnoSide }, false);
      else if (el.matches('[data-anno-field="name"]')) this.applyNameLineage();
      else if (el.matches('[data-anno-lin-add]')) { const id = el.value; el.value = ''; if (id) this.addPointLineage(id); }
      else if (el.matches('[data-lin-name]')) this.renameLineageById(el.dataset.linName ?? '', el.value);
      else if (el.matches('[data-lin-color]')) this.recolorLineage(el.dataset.linColor ?? '', el.value);
      else if (el.matches('[data-lin-filter]')) { this.annoFilter = el.value as LineageFilter; this.renderAnnos(); }

      else if (el.matches('[data-anno-kind]') && this.annoMode !== 'off') this.startAnno(el.value as 'point' | 'through' | 'ref' | 'lineage');
    });
  }

  /** 就地更新被選單穴；typing=true 時不重繪面板（保留游標與輸入焦點）。 */
  private patchPoint(patch: Partial<Pick<AnnoPoint, 'name' | 'note' | 'source' | 'side' | 'code' | 'grp' | 'ind'>>, typing: boolean) {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    if (!sel) return;
    if (isPointReadOnly(sel)) {
      this.showAnnoMsg(t().annoReadonly);
      if (!typing) this.renderAnnos();
      return;
    }
    Object.assign(sel, patch);
    // 空字串代表清除，不要留 undefined 之外的殘值
    if (patch.code === '') delete sel.code;
    if (patch.grp === '') delete sel.grp;
    if (patch.ind === '') delete sel.ind;
    sel.updatedAt = Date.now();
    if (sel.pairId) {
      const mate = this.annoDoc.points.find((q) => q.id !== sel.id && q.pairId === sel.pairId);
      if (mate) {
        if (patch.name !== undefined) mate.name = patch.name;
        if (patch.note !== undefined) mate.note = patch.note;
        if (patch.source !== undefined) mate.source = patch.source;
        if (patch.code !== undefined) { if (patch.code === '') delete mate.code; else mate.code = patch.code; }
        if (patch.grp !== undefined) { if (patch.grp === '') delete mate.grp; else mate.grp = patch.grp; }
        if (patch.ind !== undefined) { if (patch.ind === '') delete mate.ind; else mate.ind = patch.ind; }
        mate.updatedAt = Date.now();
      }
    }
    persistDoc(this.annoDoc);
    if (typing && patch.name !== undefined) {
      const lab = this.panel.querySelector(`[data-anno-pick="${sel.id}"] span`);
      if (lab) lab.textContent = patch.name;
      this.v.requestRender();
    } else {
      this.renderAnnos();
    }
  }

  /** 把目前選中的穴加入指定門派；雙側配對同步。 */
  private addPointLineage(id: string) {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    if (!sel) return;
    if (isPointReadOnly(sel)) { this.showAnnoMsg(t().annoReadonly); this.renderAnnos(); return; }
    if (!lineageById(this.annoDoc, id)) return;
    let doc = addLineageToPoint(this.annoDoc, sel.id, id);
    if (sel.pairId) {
      const mate = doc.points.find((q) => q.id !== sel.id && q.pairId === sel.pairId);
      if (mate) doc = addLineageToPoint(doc, mate.id, id);
    }
    this.annoDoc = doc;
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  /** 解除目前選中穴的某個門派；不影響其他門派，也不刪穴。 */
  private removePointLineage(id: string) {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    if (!sel) return;
    if (isPointReadOnly(sel)) { this.showAnnoMsg(t().annoReadonly); this.renderAnnos(); return; }
    let doc = removeLineageFromPoint(this.annoDoc, sel.id, id);
    if (sel.pairId) {
      const mate = doc.points.find((q) => q.id !== sel.id && q.pairId === sel.pairId);
      if (mate) doc = removeLineageFromPoint(doc, mate.id, id);
    }
    this.annoDoc = doc;
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  /** 命名即分類的輔助：名稱以某門派名開頭時，切掉前綴並把該派補進歸屬（不是唯一真相，改派隨時可改）。 */
  private applyNameLineage() {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    if (!sel || isPointReadOnly(sel)) return;
    for (const l of this.annoDoc.lineages) {
      const nm = l.name.trim();
      if (!nm || !sel.name.startsWith(nm) || sel.name.length <= nm.length) continue;
      const rest = sel.name.slice(nm.length).replace(/^[\s·・\-—_]+/, '').trim();
      if (!rest) continue;
      // 已在該派也要切掉前綴（前綴只是輸入習慣），未在才補掛派
      if (pointInLineage(sel, l.id)) { this.patchPoint({ name: rest }, false); return; }
      this.patchPoint({ name: rest }, false);
      this.addPointLineage(l.id);
      return;
    }
  }

  /** 進出「重新定位」：進入後下一次體表點擊改成移動這個穴。 */
  private toggleMove(id: string) {
    const sel = this.annoDoc.points.find((p) => p.id === id);
    if (!sel || isPointReadOnly(sel)) return;
    this.annoMoveId = this.annoMoveId === id ? null : id;
    this.renderAnnos();
    this.showAnnoMsg(this.annoMoveId ? t().annoMoveHint : '');
    this.v.canvas.classList.toggle('anno-move', !!this.annoMoveId);
  }

  /** 把指定穴移到體表新位置；成對的穴同步鏡像移動。 */
  private moveAnnoPoint(id: string, pos: { x: number; y: number; z: number }) {
    const sel = this.annoDoc.points.find((p) => p.id === id);
    if (!sel || isPointReadOnly(sel)) return;
    sel.pos = [pos.x, pos.y, pos.z];
    sel.updatedAt = Date.now();
    if (sel.pairId) {
      const mate = this.annoDoc.points.find((q) => q.id !== sel.id && q.pairId === sel.pairId);
      if (mate) { mate.pos = [-pos.x, pos.y, pos.z]; mate.updatedAt = Date.now(); }
    }
    this.annoMoveId = null;
    this.v.canvas.classList.remove('anno-move');
    persistDoc(this.annoDoc);
    this.annoSel = sel.id;
    this.v.focusAnnoPoint(new THREE.Vector3(sel.pos[0], sel.pos[1], sel.pos[2]));
    this.renderAnnos();
    this.showAnnoMsg(t().annoMoveDone);
  }

  /** 依鏡像補出對側一穴；已成對或正中線的穴不處理。 */
  private makeMate(id: string) {
    const p = this.annoDoc.points.find((q) => q.id === id);
    if (!p || p.side === 'M' || isPointReadOnly(p)) return;
    if (p.pairId) { this.showAnnoMsg(t().annoMirrorExists); return; }
    const now = Date.now();
    const pairId = newAnnoId();
    p.pairId = pairId;
    p.updatedAt = now;
    const mate: AnnoPoint = {
      ...p,
      id: newAnnoId(),
      pairId,
      side: mirrorSide(p.side),
      pos: [-p.pos[0], p.pos[1], p.pos[2]],
      createdAt: now,
      updatedAt: now,
    };
    this.annoDoc.points.push(mate);
    persistDoc(this.annoDoc);
    this.renderAnnos();
    this.showAnnoMsg(t().annoMirrorDone);
  }

  /** 一次補齊所有尚未成對的單側穴（校正完一側後再按）。 */
  private mirrorAll() {
    const targets = this.annoDoc.points.filter((p) => p.side !== 'M' && !p.pairId && !isPointReadOnly(p));
    if (!targets.length) { this.showAnnoMsg(t().annoMirrorNone); return; }
    const now = Date.now();
    for (const p of targets) {
      const pairId = newAnnoId();
      p.pairId = pairId;
      p.updatedAt = now;
      this.annoDoc.points.push({
        ...p, id: newAnnoId(), pairId, side: mirrorSide(p.side),
        pos: [-p.pos[0], p.pos[1], p.pos[2]], createdAt: now, updatedAt: now,
      });
    }
    persistDoc(this.annoDoc);
    this.renderAnnos();
    this.showAnnoMsg(`${t().annoMirrorDone} ${targets.length}`);
  }

  /** 在指定部位挑一個離既有點最遠的體表取樣點，讓同批點自然散開。 */
  private pickPos(part: string, side: PartSide, ok: ((v: [number, number, number]) => boolean) | undefined, taken: [number, number, number][]) {
    const def = PART_BY_ID.get(part);
    if (!def) return null;
    const useSide: PartSide = def.sides.includes('B') ? 'B' : side;
    const cands = samplePoints(this.atlas, part, useSide, 16).map((p) => p.pos);
    const pool = ok ? (cands.filter(ok).length ? cands.filter(ok) : cands) : cands;
    if (!pool.length) return null;
    let best: [number, number, number] = pool[0], bestScore = -1;
    for (const v of pool) {
      const d = taken.length
        ? Math.min(...taken.map((q) => Math.hypot(v[0] - q[0], v[1] - q[1], v[2] - q[2])))
        : 1e6;
      if (d > bestScore) { bestScore = d; best = [v[0], v[1], v[2]]; }
    }
    taken.push(best);
    return best;
  }

  /** 批量匯入：解析貼上的表格，建門派、建穴、按分區落點。只建一側，對側之後再補。 */
  private importBatch() {
    const text = this.batchText.trim();
    if (!text) { this.showAnnoMsg(t().annoBatchNoText); return; }
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    // 三種常見貼法都吃：Tab 分隔（表格複製）、逗號 CSV、Markdown 管線表格
    const usePipe = lines.some((l) => l.startsWith('|'));
    const useTab = !usePipe && lines.some((l) => l.includes('\t'));
    const rows = lines
      .filter((l) => !(usePipe && /^\|[\s|:-]+\|$/.test(l)))
      .map((l) => (usePipe ? l.replace(/^\|/, '').replace(/\|$/, '').split('|') : l.split(useTab ? '\t' : ',')).map((c) => c.trim()));
    const headerIdx = rows.findIndex((r) => r.some((c) => c === '穴名' || c.includes('穴名')));
    if (headerIdx >= 0) rows.splice(0, headerIdx + 1);
    const taken: [number, number, number][] = this.annoDoc.points.map((p) => [p.pos[0], p.pos[1], p.pos[2]]);
    const names = new Set(this.annoDoc.points.map((p) => p.name));
    let added = 0;
    const bad: string[] = [];
    for (const r of rows) {
      const [linName, grp, name, code, fen, sideRaw, ind] = [r[0], r[1], r[2], r[3], r[4], r[5], r[6]];
      if (!name || !fen) { bad.push(name || '(缺穴名)'); continue; }
      const block = FEN_BLOCKS[fen];
      if (!block) { bad.push(`${name}:分區「${fen}」`); continue; }
      if (names.has(name)) { bad.push(`${name}:重名`); continue; }
      const sideKey = (sideRaw || 'B').toUpperCase();
      const side: AnnoSide = sideKey === 'L' ? 'L' : sideKey === 'R' ? 'R' : sideKey === 'M' ? 'M' : 'L';
      const partSides = PART_BY_ID.get(block.part)?.sides ?? ['L', 'R'];
      const wantSide: PartSide = side === 'M' ? 'B' : side;
      const pos = this.pickPos(block.part, partSides.includes('B') ? 'B' : wantSide, block.ok, taken);
      if (!pos) { bad.push(`${name}:部位無取樣點`); continue; }
      // 門派：同名視為同一派，沒有就新建
      let linId: string | undefined = this.annoDoc.lineages.find((l) => l.name === (linName || '董氏'))?.id;
      if (!linId) {
        const res = createLineage(this.annoDoc, linName || '董氏');
        this.annoDoc = res.doc;
        linId = res.id ?? undefined;
      }
      const now = Date.now();
      this.annoDoc.points.push({
        id: newAnnoId(), kind: 'point', name, side: side === 'M' ? 'M' : side,
        pos, refs: [], note: '', source: '', hidden: false, origin: 'personal',
        lineages: linId ? [linId] : [], ...(code ? { code } : {}), ...(grp ? { grp } : {}), ...(ind ? { ind } : {}),
        createdAt: now, updatedAt: now,
      });
      names.add(name);
      added++;
    }
    this.annoFilter = 'all';
    persistDoc(this.annoDoc);
    this.renderAnnos();
    const msg = bad.length
      ? `${t().annoBatchOK} ${added}｜${t().annoBatchSkip} ${bad.length}: ${bad.slice(0, 4).join('、')}`
      : `${t().annoBatchOK} ${added}`;
    this.showAnnoMsg(msg);
  }

  /** 測試收尾用：刪掉名稱以此前綴開頭的所有單穴（連帶其透針與引用）。 */
  private purgeByPrefix() {
    const inp = $<HTMLInputElement>('[data-anno-purge]', this.panel);
    const prefix = (inp?.value ?? '').trim();
    if (!prefix) return;
    const ids = this.annoDoc.points.filter((p) => p.name.startsWith(prefix)).map((p) => p.id);
    if (!ids.length) { this.showAnnoMsg(t().annoEmpty); return; }
    for (const id of ids) {
      this.annoDoc.points = this.annoDoc.points.filter((p) => p.id !== id);
      this.annoDoc.throughs = this.annoDoc.throughs.filter((x) => x.from.annoId !== id && x.to.annoId !== id);
      for (const p of this.annoDoc.points) p.refs = p.refs.filter((r) => r.annoId !== id);
    }
    if (this.annoSel && ids.includes(this.annoSel)) this.annoSel = null;
    inp!.value = '';
    persistDoc(this.annoDoc);
    this.renderAnnos();
    this.showAnnoMsg(`${t().annoDelete}: ${ids.length}`);
  }

  /** 匯出全部標註為 JSON 檔（下載），供備份與跨裝置帶走。 */
  private exportAnnos() {
    const n = this.annoDoc.points.length + this.annoDoc.throughs.length;
    const d = new Date();
    const pad = (v: number) => String(v).padStart(2, '0');
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
    const blob = new Blob([exportJSON(this.annoDoc)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acu-nexus-annotations-${stamp}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.showAnnoMsg(t().annoExportOk.replace('{n}', String(n)));
  }

  /** 讀入 JSON 檔並驗證；先不寫入，等使用者選「附加」或「覆寫」。 */
  private readAnnoFile(inp: HTMLInputElement) {
    const file = inp.files?.[0];
    inp.value = '';
    if (!file) return;
    file.text().then((text) => {
      let next: AnnoDoc;
      try { next = importJSON(text); } catch { this.showAnnoMsg(t().annoImportBad); return; }
      this.pendingImport = next;
      this.renderAnnos();
      this.showAnnoMsg(t().annoImportAsk);
    }).catch(() => this.showAnnoMsg(t().annoImportBad));
  }

  /** 套用已讀入的檔案：附加＝改發新 ID 併入；覆寫＝整份取代。兩者都先備份舊資料。 */
  private applyImport(mode: 'append' | 'overwrite') {
    const next = this.pendingImport;
    if (!next) return;
    try { localStorage.setItem(ANNO_BACKUP_KEY, exportJSON(this.annoDoc)); } catch { /* 隱私模式忽略 */ }
    let n = 0;
    if (mode === 'overwrite') {
      this.annoDoc = next;
      n = next.points.length + next.throughs.length;
    } else {
      const r = appendDoc(this.annoDoc, next);
      this.annoDoc = r.doc;
      n = r.added;
    }
    this.pendingImport = null;
    this.annoSel = null;
    persistDoc(this.annoDoc);
    this.renderAnnos();
    const total = this.annoDoc.points.length + this.annoDoc.throughs.length;
    this.showAnnoMsg(mode === 'overwrite'
      ? t().annoImportOk.replace('{n}', String(n))
      : t().annoImportAppendOk.replace('{n}', String(n)).replace('{m}', String(total)));
  }

  private showAnnoMsg(text: string) {
    const e = $<HTMLElement>('[data-anno-msg]', this.panel);
    if (!e) return;
    e.textContent = text;
    e.hidden = !text;
  }

  /** 新增門派：名稱必填，顏色取目前選的色塊；重名只提示，不擋。 */
  private addLineage() {
    const s = t();
    const input = $<HTMLInputElement>('[data-lin-new]', this.panel);
    const color = $<HTMLInputElement>('[data-lin-new-color]', this.panel);
    const r = createLineage(this.annoDoc, input?.value ?? '', { color: color?.value });
    if (r.error) { this.showAnnoMsg(s.annoLineageNeedName); return; }
    this.annoDoc = r.doc;
    this.linArmedFor = null;
    persistDoc(this.annoDoc);
    this.showAnnoMsg(r.warning ? s.annoLineageDup : '');
    this.renderAnnos();
  }

  /** 行內改名（失焦或 Enter 觸發，不需逐字重繪）。 */
  private renameLineageById(id: string, name: string) {
    const s = t();
    const r = renameLineage(this.annoDoc, id, name);
    if (r.error === 'readonly') { this.showAnnoMsg(s.annoLineageReadonly); this.renderAnnos(); return; }
    if (r.error === 'empty-name') { this.showAnnoMsg(s.annoLineageNeedName); this.renderAnnos(); return; }
    if (!r.id) return;
    this.annoDoc = r.doc;
    persistDoc(this.annoDoc);
    this.showAnnoMsg(r.warning ? s.annoLineageDup : '');
    this.renderAnnos();
  }

  private recolorLineage(id: string, color: string) {
    const r = setLineageColor(this.annoDoc, id, color || null);
    if (r.error) { this.showAnnoMsg(t().annoLineageReadonly); this.renderAnnos(); return; }
    this.annoDoc = r.doc;
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  /** 刪除門派需二次點擊；只解除穴的歸屬，不刪穴。 */
  private removeLineage(id: string) {
    const s = t();
    const target = lineageById(this.annoDoc, id);
    if (!target) return;
    if (isLineageReadOnly(target)) { this.showAnnoMsg(s.annoLineageReadonly); return; }
    if (this.linArmedFor !== id) {
      this.linArmedFor = id;
      this.showAnnoMsg(s.annoLineageConfirm);
      this.renderAnnos();
      return;
    }
    const r = deleteLineage(this.annoDoc, id);
    if (r.error) { this.showAnnoMsg(s.annoLineageReadonly); return; }
    this.annoDoc = r.doc;
    this.linArmedFor = null;
    persistDoc(this.annoDoc);
    this.renderAnnos();
    this.showAnnoMsg(`${s.annoLineageDeleted} ${r.cleared}`);
  }

  private deleteAnno(id: string) {
    const target = this.annoDoc.points.find((p) => p.id === id);
    if (isPointReadOnly(target)) { this.showAnnoMsg(t().annoReadonly); return; }
    if (this.annoDelArmed !== id) {
      this.annoDelArmed = id;
      this.showAnnoMsg(t().annoDelConfirm);
      this.renderAnnos();
      return;
    }
    const ids = target?.pairId
      ? this.annoDoc.points.filter((p) => p.pairId === target.pairId).map((p) => p.id)
      : [id];
    this.annoDoc.points = this.annoDoc.points.filter((p) => !ids.includes(p.id));
    this.annoDoc.throughs = this.annoDoc.throughs.filter((x) => !ids.includes(x.id));
    // 以被刪單穴為端點或參考的條目一併移除，避免懸空引用
    this.annoDoc.throughs = this.annoDoc.throughs.filter((x) => !ids.includes(x.from.annoId ?? '') && !ids.includes(x.to.annoId ?? ''));
    for (const p of this.annoDoc.points) p.refs = p.refs.filter((r) => !ids.includes(r.annoId ?? ''));
    if (this.annoSel && ids.includes(this.annoSel)) this.annoSel = null;
    this.annoDelArmed = null;
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  private removeRef(i: number) {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    if (!sel) return;
    if (isPointReadOnly(sel)) { this.showAnnoMsg(t().annoReadonly); return; }
    sel.refs = sel.refs.filter((_, k) => k !== i);
    sel.updatedAt = Date.now();
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  private addRef() {
    const sel = this.annoDoc.points.find((p) => p.id === this.annoSel);
    const inp = $<HTMLInputElement>('[data-anno-ref-input]', this.panel);
    if (!sel || !inp) return;
    if (isPointReadOnly(sel)) { this.showAnnoMsg(t().annoReadonly); return; }
    const ep = this.parseEp(inp.value);
    if (!ep) { inp.setAttribute('aria-invalid', 'true'); return; }
    inp.removeAttribute('aria-invalid');
    if (ep.annoId === sel.id) return;
    if (sel.refs.some((r) => (r.annoId && r.annoId === ep.annoId) || (r.code && ep.code && r.code === ep.code))) return;
    sel.refs.push(ep.annoId ? { kind: 'anno', annoId: ep.annoId } : { kind: 'point', code: ep.code });
    sel.updatedAt = Date.now();
    inp.value = '';
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  private addThrough() {
    const a = $<HTMLInputElement>('[data-anno-from]', this.panel), b = $<HTMLInputElement>('[data-anno-to]', this.panel);
    const from = this.parseEp(this.annoFromText), to = this.parseEp(this.annoToText);
    a?.removeAttribute('aria-invalid'); b?.removeAttribute('aria-invalid');
    if (!from) a?.setAttribute('aria-invalid', 'true');
    if (!to) b?.setAttribute('aria-invalid', 'true');
    if (!from || !to) { this.showAnnoMsg(t().annoNeedPoint); return; }
    const now = Date.now();
    this.annoDoc.throughs.push({
      id: newAnnoId(), kind: 'through', name: `${this.epLabel(from)} → ${this.epLabel(to)}`,
      from, to, note: '', source: '', hidden: false, createdAt: now, updatedAt: now,
    });
    this.annoFromText = '';
    this.annoToText = '';
    persistDoc(this.annoDoc);
    this.renderAnnos();
  }

  private relabelAnnoCount() {
    const e = $('[data-anno-count]', this.panel);
    if (e) e.textContent = String(this.annoDoc.points.length + this.annoDoc.throughs.length);
  }

  // ------------------------------------------------------------------ state -> scene
  refresh() {
    // 換到別的方或選了單穴時，新中醫方的透針疊層自動收起
    if (this.tcmId && this.groupSel !== `tcm:${this.tcmId}`) { this.tcmId = null; this.tcmSide = 'L'; this.renderAnnos(); }
    const pts = this.atlas.points, P = this.v.points, dim = this.v.dimColor;
    const c = new THREE.Color();
    // 鄰近模式：只留選取點與同側＋中線的鄰近點，其餘穴位與經脈全部隱藏
    const nearbyOn = this.nearbyRadius > 0 && !!this.sel;
    // 特定穴分組模式：只留組內穴位，其餘穴位與經脈全部隱藏
    const groupOn = this.groupSel !== null;
    // 針方／自訂組合隔離時把標註層（奇穴 153 點、自建點、區域）一起收起來，
    // 否則「只亮這一方」會被滿身紫圈蓋掉；解除選擇即恢復。
    // 新中醫針方例外：標注層要留著畫透針，內容由 syncAnnoScene 只放這一方
    const hideAnno = !!this.groupSel && /^(tb:|tbmod:|ni(-sec)?:|rx:|custom:)/.test(this.groupSel) && !this.tcmId;
    this.v.annoMarkers.mesh.visible = !hideAnno;
    this.v.annoAreas.group.visible = !hideAnno;
    this.v.annoLinks.group.visible = !hideAnno;
    let groupCodes: Set<string> | null = null;
    // 規則：超過 5 個穴道且超過 3 條經絡 → 只顯示穴位、隱藏全部經絡，用高對比圓圈標註
    let groupRingMode = false;
    if (groupOn) {
      groupCodes = new Set(this.selectionCodes(this.groupSel!));
      // 奇穴（EX-）在 3D 層沒有落點，這裡給空字串而不是讓 undefined 炸掉整個面板
      const merOf = (code: string) =>
        (this.atlas.byId.get(`${code}_L`) || this.atlas.byId.get(`${code}_M`) || this.atlas.byId.get(`${code}_R`))?.meridian ?? '';
      groupRingMode = groupCodes.size > 5 && new Set([...groupCodes].map(merOf)).size > 3;
    }
    let selIndex = -1;
    if (nearbyOn) {
      selIndex = pts.indexOf(this.sel!);
      this.nearbySet = new Set(nearbyIndices(pts, selIndex, this.nearbyRadius));
    } else this.nearbySet = new Set();
    for (let i = 0; i < pts.length; i++) {
      const m = pts[i].meridian;
      const isSel = this.sel === pts[i];
      c.copy(this.colors[i]);
      if (groupOn) {
        const keep = groupCodes!.has(pts[i].code);
        P.setColor(i, c);
        P.setFlag(i, isSel ? 1 : keep ? 2 : 0);
        P.setSize(i, keep ? 1 : 0);
        continue;
      }
      if (nearbyOn) {
        const keep = isSel || this.nearbySet.has(i);
        P.setColor(i, c);
        P.setFlag(i, isSel ? 1 : this.nearbySet.has(i) ? 2 : 0);
        P.setSize(i, keep ? 1 : 0);
        continue;
      }
      const hidden = !this.show.points || (this.isolate !== null && m !== this.isolate);
      const dimmed = this.hoverMer !== null && m !== this.hoverMer && !hidden;
      if (dimmed && !isSel) c.lerp(dim, 0.72);
      P.setColor(i, c);
      P.setFlag(i, isSel ? 1 : 0);
      P.setSize(i, hidden && !isSel ? 0 : isSel ? 1 : i === this.hover ? 1.4 : dimmed ? 0.72 : 1);
    }
    for (const m of MERIDIANS) {
      if (groupOn) {
        if (groupRingMode) { this.v.lines.setState(m.code, 0, dim); continue; }
        const relevant = pts.some((p) => groupCodes!.has(p.code) && p.meridian === m.code);
        this.v.lines.setState(m.code, relevant ? 2 : 0, dim);
        continue;
      }
      if (nearbyOn) {
        const relevant = m.code === this.sel!.meridian ||
          [...this.nearbySet].some((i) => pts[i].meridian === m.code);
        this.v.lines.setState(m.code, relevant ? 2 : 0, dim);
        continue;
      }
      const hidden = !this.show.lines || (this.isolate !== null && m.code !== this.isolate);
      const s = hidden ? 0 : this.hoverMer === m.code ? 2 : this.hoverMer ? 0.5 : 1;
      this.v.lines.setState(m.code, s, dim);
    }
    this.v.rulers.group.visible = this.show.rulers;
    this.labels.hidden = !this.show.rulers;
    $('.rwrap', this.panel).hidden = !this.show.rulers;
    this.v.rulers.setRegion(this.region);
    const mlist = $('.mlist', this.panel);
    mlist.classList.toggle('isolating', !!this.isolate);
    mlist.querySelectorAll<HTMLElement>('button[data-mer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mer === this.isolate)));
    ($('[data-showall]', this.panel) as HTMLElement).hidden = !this.isolate;
    // 分組按鈕 pressed 狀態與列高亮
    this.panel.querySelectorAll<HTMLElement>('[data-grp]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.grp === this.groupSel));
      b.parentElement!.classList.toggle('active', b.dataset.grp === this.groupSel);
    });
    // 範圍圈：開啟時圆心＝選取點、半徑＝寸數換算 mm；關閉或分組模式時隱藏
    if (nearbyOn) this.v.nearbyRing.set(this.v.pointPosition(selIndex), this.nearbyRadius * MM_PER_CUN);
    else this.v.nearbyRing.set(new THREE.Vector3(), 0);
    // 分組標註圈：五輸單經用一個大圓圈住五點；其餘觸發規則的分組每點一圈
    if (groupOn) {
      const specs: RingSpec[] = [];
      if (this.groupSel!.startsWith('shu:')) {
        // 五輸單經：只在右側（R）畫一個大圓，圈住五個穴位，避免雙側圈被面板/視角擋住
        const codes = this.selectionCodes(this.groupSel!);
        const pos = codes.map((c) => {
          const p = this.atlas.byId.get(`${c}_R`);
          return p ? this.v.pointPosition(pts.indexOf(p)) : null;
        });
        if (!pos.some((p) => !p)) {
          const { center, radius } = enclosingCircle(pos as THREE.Vector3[]);
          specs.push({ center, radiusMm: Math.max(radius * 1.15, 12) });
        }
      } else {
        // 其餘所有分組：每個穴位個別一個圓圈
        for (let i = 0; i < pts.length; i++) {
          if (groupCodes!.has(pts[i].code)) specs.push({ center: this.v.pointPosition(i), radiusMm: 8 });
        }
      }
      this.v.setGroupRings(specs);
    } else this.v.setGroupRings([]);
    this.v.requestRender();
  }

  setLayer(id: LayerId, on: boolean) {
    const range = $<HTMLInputElement>('.slider input', this.panel);
    this.v.body.want(id, on);
    const inner = LAYERS.filter((l) => l.id !== 'skin' && this.v.body.isWanted(l.id)).length;
    if (id !== 'skin' && on && this.v.body.isWanted('skin') && this.v.body.skinOpacity > 0.99) {
      this.autoSkin = true; this.setSkinOpacity(AUTO_SKIN); range.value = String(AUTO_SKIN * 100);
    } else if (id !== 'skin' && !on && inner === 0 && this.autoSkin) {
      this.autoSkin = false; this.setSkinOpacity(1); range.value = '100';
    }
    (this.panel.querySelector('.slider') as HTMLElement).style.opacity = this.v.body.isWanted('skin') ? '1' : '0.4';
    range.disabled = !this.v.body.isWanted('skin');
  }
  private setSkinOpacity(a: number) {
    this.v.body.setSkinOpacity(a);
    const out = this.panel.querySelector('.slider output'); if (out) out.textContent = `${Math.round(a * 100)}%`;
  }

  // ------------------------------------------------------------------ selection
  select(p: Point | null, fly = false, animate = true) {
    // 選任何一顆 361 穴就解除奇穴整組隔離，免得畫面上只剩一組奇穴卻跳到別處
    if (this.annoGroup) { this.annoGroup = null; this.renderAnnos(); }
    // 也一併退出新中醫針方，否則透針疊層會一直壓在畫面上
    if (this.tcmId) {
      this.tcmId = null; this.tcmSide = 'L';
      if (this.groupSel?.startsWith('tcm:')) this.groupSel = null;
      this.renderAnnos();
    }
    this.sel = p;
    this.rxIdxAll = false;        // 換穴時「見於這些方」回到 3 條
    if (!p) this.nearbyRadius = 0; // 關卡後重置，下次開卡從關閉開始
    if (p && this.isolate && p.meridian !== this.isolate) this.isolate = null;
    this.refresh();
    this.card.hidden = !p;
    document.getElementById('explore')!.classList.toggle('card-open', !!p);
    this.updateLens();
    if (p) {
      this.renderCard();
      history.replaceState(null, '', `${location.pathname}${location.search}#${p.id}`);
      if (fly) {
        this.v.focusPoint(p, undefined, animate, mobile() ? this.card.offsetHeight / 2 : 0);
        this.syncFaceFromPoint(p);
      }
      this.ping(p);
    } else if (/^#[A-Z]{2}\d+_[LRM]$/.test(location.hash)) {
      history.replaceState(null, '', `${location.pathname}${location.search}`);
    }
  }
  /** 點選的穴若在明顯的背面/正面，就把「部位導航」的正面/背面鈕同步到那一面，避免按鈕說正面、畫面看背面 */
  private syncFaceFromPoint(p: Point) {
    const n = this.v.body.normalAt(new THREE.Vector3(...p.pos));
    this.syncFaceFromNormal(n);
  }

  /** 一組穴（針方/分組）：多數穴在哪一面，就把正面/背面鈕切到那一面 */
  private syncFaceFromCodes(codes: string[]) {
    let z = 0, n = 0;
    for (const c of codes) {
      const pt = this.atlas.byId.get(`${c}_L`) || this.atlas.byId.get(`${c}_M`) || this.atlas.byId.get(`${c}_R`);
      if (!pt) continue;
      const no = this.v.body.normalAt(new THREE.Vector3(...pt.pos));
      if (no) { z += no.z; n++; }
    }
    if (!n) return;
    this.syncFaceFromNormal(new THREE.Vector3(0, 0, z / n));
  }

  private syncFaceFromNormal(n: THREE.Vector3 | null) {
    if (!this.partSel || !n || Math.abs(n.z) < 0.3) return;
    const face: Face = n.z < 0 ? 'back' : 'front';
    if (face === this.partFace) return;
    this.partFace = face;
    this.renderPartFig();
    this.renderPartList();
  }

  private ping(p: Point) {
    // short expanding ring at the selected point
    if (this.v.reducedMotion.matches) return;
    const i = this.atlas.points.indexOf(p); const t0 = performance.now();
    const step = () => {
      const k = (performance.now() - t0) / 420; if (this.sel !== p) return;
      this.v.points.setSize(i, k < 1 ? 1 + 0.5 * Math.sin(k * Math.PI) : 1);
      this.v.requestRender();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private neighbours(p: Point) {
    const same = this.atlas.points.filter((q) => q.meridian === p.meridian && (q.side === p.side));
    same.sort((a, b) => a.index - b.index);
    const i = same.indexOf(p);
    return { prev: same[i - 1] || null, next: same[i + 1] || null };
  }

  private renderCard() {
    const p = this.sel; if (!p) return;
    const s = t(), lang = getLang();
    const m = MERIDIAN.get(p.meridian)!;
    const bone = boneName(p.nearest_bone);
    const boneSide = bone.side ? ` (${bone.side === 'L' ? s.side_L : s.side_R})` : '';
    const { prev, next } = this.neighbours(p);
    const mirror = p.side === 'M' ? null : this.atlas.byId.get(`${p.code}_${p.side === 'L' ? 'R' : 'L'}`);
    const lifted = this.v.lifted && !!this.atlas.lift.points[p.id];
    // 主治：最多 5 條，超過補「等等」；無資料時顯示暫無資料說明
    const ind = this.atlas.indications.points[p.code];
    let indHtml: string;
    if (ind && ind.zh.length > 0) {
      const items = lang === 'en'
        ? ind.en.map((x) => x.replace(/\.$/, ''))
        : ind.zh.map((x) => lang === 'zh-Hant' ? toHant(x) : x);
      const shown = items.slice(0, 5);
      if (items.length > 5) shown.push(s.etc);
      indHtml = `<dt>${esc(s.indications)}</dt><dd><ul class="ind-list">${shown.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></dd>`;
    } else {
      indHtml = `<dt>${esc(s.indications)}</dt><dd class="sub">${esc(s.noData)}</dd>`;
    }
    // 鄰近穴位下拉：關閉或 0.5/1/2/3 寸，並顯示命中數量
    const unit = lang === 'en' ? 'cun' : '寸';
    const cntText = lang === 'zh-Hant' ? toHant(s.nearbyCount(this.nearbySet.size)) : s.nearbyCount(this.nearbySet.size);
    // 名單：只顯示名稱（英文用拼音），依距離排序，可點擊跳轉；零命中顯示說明
    let nearbyListHtml = '';
    if (this.nearbyRadius > 0) {
      const rows = [...this.nearbySet].map((i) => {
        const q = this.atlas.points[i];
        const d = Math.hypot(q.pos[0] - p.pos[0], q.pos[1] - p.pos[1], q.pos[2] - p.pos[2]);
        const label = lang === 'en' ? q.name_pinyin : lang === 'zh-Hant' ? toHant(q.name_zh) : q.name_zh;
        return { i, d, label };
      }).sort((a, b) => a.d - b.d);
      nearbyListHtml = rows.length
        ? `<ul class="nearby-names">${rows.map((o) => `<li><button type="button" class="link-btn" data-act="nearby-jump" data-i="${o.i}">${esc(o.label)}</button></li>`).join('')}</ul>`
        : `<span class="sub">${esc(s.nearbyEmpty)}</span>`;
    }
    // 見於這些方（證據陳列）：預設 3 條，多的可展開；點方名跳到該方
    const idx = rxIndexSlices(p.code, this.rxIdxAll ? 999 : 3);
    const idxList = idx.shown.map((rx) =>
      `<li><button type="button" class="link-btn" data-act="rx-jump" data-rx="tb:${rx.id}">${esc(
        lang === 'en' ? `${rx.disease} ${rx.page}` : zhDisplay(rxTitle(rx), lang))}</button>` +
      `<span class="mk">${esc(rx.id)}</span></li>`).join('');
    const rxIdxHtml = `<dt>${esc(s.rxIdxTitle)}</dt><dd>` + (idx.total
      ? `<ul class="rx-idx-list">${idxList}</ul>` +
        (idx.total > 3 && !this.rxIdxAll
          ? `<button type="button" class="mini" data-act="rx-idx-more">${esc(s.rxIdxMore(idx.more))}</button>`
          : '')
      : `<span class="sub">${esc(s.rxIdxNone)}</span>`) + `</dd>`;
    const nearbyHtml = `<dt>${esc(s.nearbyTitle)}</dt><dd><select class="nearby-select" data-nearby aria-label="${esc(s.nearbyTitle)}">
      <option value="0">${esc(s.nearbyOff)}</option>
      ${NEARBY_RADII_CUN.map((r) => `<option value="${r}" ${r === this.nearbyRadius ? 'selected' : ''}>${r} ${unit}</option>`).join('')}
    </select><span class="sub nearby-count">${cntText}</span>${nearbyListHtml}</dd>`;
    this.card.innerHTML = `
      <div class="card-top">
        <div class="card-code"><b>${p.code}</b><span class="badge">${esc(p.side === 'M' ? s.side_M : p.side === 'L' ? s.side_L : s.side_R)}</span></div>
        <button type="button" class="icon-btn" data-act="close" aria-label="${esc(s.close)}" title="${esc(s.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <h2 class="card-name">${esc(p.name_pinyin)}<span class="zh" lang="${zhLangAttr(lang)}">${esc(zhDisplay(p.name_zh, lang))}</span></h2>
      <div class="card-mer"><span class="dot" style="background:${m.color}"></span>${esc(meridianName(p.meridian, lang))}<span class="mk">· ${p.meridian}${p.index}</span></div>
      <div class="readout" role="group" aria-label="${esc(s.position)} (mm)">
        <div class="ro-head"><span>${esc(s.position)} <small>mm</small></span><button type="button" class="mini" data-act="copy-pos">${esc(s.copy)}</button></div>
        <div class="ro-grid"><div><span>x</span><b>${fmt(p.pos[0])}</b></div><div><span>y</span><b>${fmt(p.pos[1])}</b></div><div><span>z</span><b>${fmt(p.pos[2])}</b></div></div>
      </div>
      <dl>
        <dt>${esc(s.side)}</dt><dd>${p.side === 'M' ? esc(s.side_M) : esc(p.side === 'L' ? s.side_L : s.side_R)}${mirror ? ` <button type="button" class="mini" data-act="mirror">${esc(s.mirror)} →</button>` : ''}</dd>
        <dt>${esc(s.nearestBone)}</dt><dd title="${esc(p.nearest_bone)}">${isZh(lang) ? esc(lang === 'zh-Hant' ? toHant(boneZh(p.nearest_bone)) : boneZh(p.nearest_bone)) : esc(bone.name) + esc(boneSide)}</dd>
        <dt>${esc(s.boneDistance)}</dt><dd><span class="tnum">${mmToCun(p.bone_distance_mm)} ${lang === 'en' ? 'cun' : '寸'}</span><span class="sub">${esc(s.boneNote)}</span></dd>
        <dt>${esc(s.locTitle)}</dt><dd>${esc(locationText(p.nearest_bone, p.bone_distance_mm, lang))}</dd>
        ${indHtml}
        ${rxIdxHtml}
        ${nearbyHtml}
      </dl>
      ${lifted ? `<p class="card-note"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/></svg>${esc(s.lifted)}</p>` : ''}
      <div class="card-actions">
        <div class="card-nav">
          <button type="button" class="nav-btn" data-act="prev" ${prev ? '' : 'disabled'} aria-label="${esc(s.prev)}${prev ? ` ${prev.code}` : ''}" title="${esc(s.prev)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>${prev ? prev.code : ''}</button>
          <button type="button" class="nav-btn" data-act="next" ${next ? '' : 'disabled'} aria-label="${esc(s.next)}${next ? ` ${next.code}` : ''}" title="${esc(s.next)}">${next ? next.code : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button>
        </div>
        <button type="button" class="mini" data-act="link">${esc(s.copyLink)}</button>
      </div>`;
  }
  private cardClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null; if (!b || !this.sel) return;
    const p = this.sel;
    switch (b.dataset.act) {
      case 'close': this.select(null); break;
      case 'copy-pos': copyText(`${fmt(p.pos[0])}, ${fmt(p.pos[1])}, ${fmt(p.pos[2])}`).then((ok) => ok && flash(b, t().copied)); break;
      case 'link': copyText(`${SITE_URL}#${p.id}`).then((ok) => ok && flash(b, t().copied)); break;
      case 'mirror': { const q = this.atlas.byId.get(`${p.code}_${p.side === 'L' ? 'R' : 'L'}`); if (q) this.select(q, true); break; }
      case 'prev': case 'next': { const n = this.neighbours(p)[b.dataset.act as 'prev' | 'next']; if (n) this.select(n, true); break; }
      case 'nearby-jump': { const q = this.atlas.points[+(b as HTMLElement).dataset.i!]; if (q) this.select(q, true); break; }
      case 'rx-jump': { const id = b.dataset.rx!; this.openRxTab(id); break; }
      case 'rx-idx-more': { this.rxIdxAll = true; this.renderCard(); break; }
    }
  }

  // ------------------------------------------------------------------ canvas interaction
  // ------------------------------------------------------------------ 部位導航
  /** 手掌依正背面改叫手背；英文方塊內用短名，避免擠出方塊 */
  private partLabel(def: PartDef, face: Face, short = true): string {
    const lang: Lang = getLang();
    const zhName = def.id === 'hand' ? (face === 'front' ? '手掌' : '手背') : def.zh;
    if (lang === 'en') {
      if (def.id === 'hand') return face === 'front' ? 'Palm' : 'Dorsum';
      return short ? (PART_SHORT_EN[def.id] || def.en) : def.en;
    }
    return zhDisplay(zhName, lang);
  }

  /** 方塊人：每個部位的真實包圍盒按比例畫成方塊，正面／背面只留該面看得到的部位 */
  private renderPartFig() {
    const fig = $('[data-part-fig]', this.panel); if (!fig) return;
    const X0 = -350, X1 = 350, Y0 = 0, Y1 = 1720;
    const W = X1 - X0, H = Y1 - Y0;
    const out: string[] = [];
    for (const def of PARTS) {
      if (!def.faces.includes(this.partFace)) continue;
      for (const side of def.sides) {
        const side0 = def.sides.length === 1 && def.sides[0] === 'B' ? 'B' : side;
        const b = partBox(this.atlas, def.id, side0, 5, 90);
        if (!b) continue;
        const left = ((b.min[0] - X0) / W) * 100;
        const top = ((Y1 - b.max[1]) / H) * 100;
        const w = ((b.max[0] - b.min[0]) / W) * 100;
        const h = ((b.max[1] - b.min[1]) / H) * 100;
        const on = !!this.partSel && this.partSel.id === def.id && this.partSel.side === side0;
        out.push(`<button type="button" class="pblk" data-part-id="${esc(def.id)}" data-part-side="${side0}" aria-pressed="${on}" ` +
          `style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%">` +
          `<span>${esc(this.partLabel(def, this.partFace))}</span></button>`);
      }
    }
    fig.innerHTML = out.join('');
    this.panel.querySelectorAll<HTMLElement>('[data-face]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.face === this.partFace)));
  }

  /** 方塊下方列該部位隨機抽到的穴，點一個就飛過去 */
  private renderPartList() {
    const list = $('[data-part-list]', this.panel), cur = $('[data-part-cur]', this.panel);
    if (!list) return;
    if (!this.partSel) { list.innerHTML = ''; if (cur) cur.textContent = ''; return; }
    const def = PART_BY_ID.get(this.partSel.id);
    if (cur && def) cur.textContent = this.partLabel(def, this.partFace, false) + (this.partSel.side === 'B' ? '' : ` ${this.partSel.side}`);
    const lang: Lang = getLang();
    list.innerHTML = this.partPick.map((p) => {
      const name = lang === 'en' ? p.name_pinyin : zhDisplay(p.name_zh, lang);
      return `<li><button type="button" class="part-pt" data-part-point="${esc(p.id)}">` +
        `<span class="pn">${esc(name)}</span><span class="pc">${esc(p.code)}</span><span class="ps">${esc(p.side)}</span></button></li>`;
    }).join('');
  }

  /** 一鍵對正：有選部位就正對該部位，否則正對目前選中的穴，都沒有就回正面 */
  private alignView() {
    if (this.partSel) this.v.focusPart(this.partSel.id, this.partSel.side, this.partFace);
    else if (this.sel) this.v.focusPoint(this.sel, 520);
    else this.v.setView('front');
  }

  /** 點方塊：記住選中部位、抽五個穴、鏡頭先框到該部位 */
  private pickPart(id: string, side: PartSide) {
    this.partSel = { id, side };
    this.partPick = samplePoints(this.atlas, id, side, 5);
    this.v.focusPart(id, side, this.partFace);
    this.renderPartFig();
    this.renderPartList();
  }

  private bindCanvas() {
    const cv = this.v.canvas;
    let down: { x: number; y: number; t: number; type: string } | null = null;
    let pending: { x: number; y: number } | null = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType }; cv.classList.add('dragging'); this.setHover(-1); });
    window.addEventListener('pointerup', (e) => {
      cv.classList.remove('dragging');
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
      const type = down.type; down = null;
      if (e.target !== cv || moved > 6 || dt > 600) return;
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      // 重新定位優先於落新點
      if (this.annoMoveId) {
        const hit = this.v.hitSurface(px, py);
        if (hit) this.moveAnnoPoint(this.annoMoveId, hit.pos);
        return;
      }
      // 標註模式：點人體表面落一個標記，不與穴位選取爭用
      if (this.annoMode === 'point' || this.annoMode === 'ref' || this.annoMode === 'lineage') {
        const hit = this.v.hitSurface(px, py);
        if (hit) this.addAnnoPoint(hit.pos, this.annoMode === 'ref' ? 'ref' : undefined, this.annoMode === 'lineage');
        return;
      }
      // 區域標註（夾脊帶、三角灸等）優先：點在區域上就聚焦整塊區域
      const ai = this.v.pickArea(px, py);
      if (ai !== null) { this.focusArea(ai); return; }
      const id = this.v.pick(px, py, type === 'touch' ? 16 : 7);
      if (id >= 0) this.select(this.atlas.points[id], true);
      else if (this.sel && type !== 'touch') this.select(null);
    });
    cv.addEventListener('pointermove', (e) => {
      if (down || e.pointerType === 'touch') return;
      // 表面落點／參考點模式：不跟隨穴位浮現提示框，避免遮住新標記
      if (this.annoMode === 'point' || this.annoMode === 'ref' || this.annoMode === 'lineage') { if (this.hover >= 0) this.setHover(-1); return; }
      const r = cv.getBoundingClientRect();
      const first = !pending;
      pending = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (first) requestAnimationFrame(() => {
        if (!pending) return; const q = pending; pending = null;
        const ai = this.v.pickArea(q.x, q.y);
        this.v.highlightArea(ai);
        cv.classList.toggle('area-hover', ai !== null);
        this.setHover(ai !== null ? -1 : this.v.pick(q.x, q.y, 4));
      });
    });
    cv.addEventListener('pointerleave', () => { pending = null; this.setHover(-1); this.v.highlightArea(null); cv.classList.remove('area-hover'); });
    cv.addEventListener('keydown', (e) => {
      const map: Record<string, View> = { f: 'front', b: 'back', l: 'left', r: 'right', h: 'home' };
      if (map[e.key]) { this.v.setView(map[e.key]); e.preventDefault(); }
    });
    new ResizeObserver(() => this.resize()).observe(document.getElementById('stage')!);
  }

  resize() {
    const st = document.getElementById('stage')!;
    this.v.reserveY = mobile() ? 120 : 140;
    this.v.resize(st.clientWidth, st.clientHeight);
    this.updateLens(true);
  }
  private updateLens(now = false) {
    if (mobile()) this.lensTarget = 0;
    else {
      const left = this.panel.offsetWidth + 16;
      const right = this.sel ? this.card.offsetWidth + 16 : 0;
      this.lensTarget = (left - right) / 2;
    }
    if (now || this.v.reducedMotion.matches) { this.lens = this.lensTarget; this.v.lensShift = this.lens; this.v.applyLens(); this.v.requestRender(); return; }
    const t0 = performance.now(), from = this.lens;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 380); const e = 1 - Math.pow(1 - k, 3);
      this.lens = from + (this.lensTarget - from) * e; this.v.lensShift = this.lens; this.v.applyLens(); this.v.requestRender();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private setHover(i: number) {
    if (i === this.hover) return;
    const old = this.hover; this.hover = i;
    const P = this.v.points;
    if (old >= 0 && this.atlas.points[old] !== this.sel) P.setSize(old, this.show.points && (!this.isolate || this.atlas.points[old].meridian === this.isolate) ? (this.hoverMer && this.atlas.points[old].meridian !== this.hoverMer ? 0.72 : 1) : 0);
    if (i >= 0 && this.atlas.points[i] !== this.sel) P.setSize(i, 1.4);
    this.v.canvas.classList.toggle('over-point', i >= 0);
    if (i < 0) { this.tooltip.hidden = true; } else {
      const p = this.atlas.points[i]; const m = MERIDIAN.get(p.meridian)!; const lang = getLang();
      const side = p.side === 'M' ? '' : ` <span class="zh">${p.side === 'L' ? t().side_L : t().side_R}</span>`;
      this.tooltip.innerHTML = `<span class="sw" style="background:${m.color}"></span><b>${p.code}</b>${esc(p.name_pinyin)} <span class="zh" lang="${zhLangAttr(lang)}">${esc(zhDisplay(p.name_zh, lang))}</span>${side}`;
      this.tooltip.hidden = false;
      this.placeTooltip();
    }
    this.v.requestRender();
  }
  private placeTooltip() {
    if (this.hover < 0) return;
    const s = this.v.project(this.v.pointPosition(this.hover));
    if (!s) { this.tooltip.hidden = true; return; }
    this.tooltip.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, calc(-100% - 12px))`;
  }

  // ------------------------------------------------------------------ per-frame overlays
  private buildRulerLabels() {
    this.labels.innerHTML = '';
    const lang = getLang();
    for (const L of this.v.rulers.labels) {
      const el = document.createElement('span'); el.className = 'rlabel';
      el.textContent = isZh(lang) ? `${L.ruler.cun} ${t().cun}` : `${L.ruler.cun} cun`;
      el.title = isZh(lang) ? (lang === 'zh-Hant' ? toHant(L.ruler.label_zh) : L.ruler.label_zh) : L.ruler.label_en;
      this.labels.append(el); L.el = el;
    }
    this.v.requestRender();
  }
  private afterRender() {
    this.placeTooltip();
    if (this.show.rulers) {
      const camDir = new THREE.Vector3(); this.v.camera.getWorldDirection(camDir);
      for (const L of this.v.rulers.labels) {
        if (!L.el) continue;
        if (!this.v.rulers.isRulerVisible(L.ruler.id)) { L.el.style.display = 'none'; continue; }
        const s = this.v.project(L.mid);
        if (!s) { L.el.style.display = 'none'; continue; }
        L.el.style.display = '';
        L.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
        L.el.classList.toggle('far', L.out.dot(camDir) > 0.25);
      }
    }
    // axes gizmo
    const ax = this.ui.querySelector('.axes'); if (!ax) return;
    const q = this.v.camera.quaternion.clone().invert();
    const parts: string[] = [];
    const axes: [THREE.Vector3, string][] = [[new THREE.Vector3(1, 0, 0), 'x'], [new THREE.Vector3(0, 1, 0), 'y'], [new THREE.Vector3(0, 0, 1), 'z']];
    for (const [a, n] of axes) {
      const d = a.clone().applyQuaternion(q); const x = d.x * 17, y = -d.y * 17;
      parts.push(`<path d="M0 0L${x.toFixed(1)} ${y.toFixed(1)}" opacity="${(0.55 + 0.45 * (d.z + 1) / 2).toFixed(2)}"/><text x="${(d.x * 24).toFixed(1)}" y="${(-d.y * 24 + 3).toFixed(1)}" text-anchor="middle">${n}</text>`);
    }
    ax.innerHTML = `<circle r="1.6" class="i-fill"/>${parts.join('')}`;
  }

  // ------------------------------------------------------------------ deep links, keyboard, page widgets
  applyHash(animate: boolean) {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    // 針方深連結：#rx=RX-TB-018[,mod] → 展開該方（,mod 連加減穴一起亮）
    const rx = parseRxHash(h);
    if (rx) {
      // 倪師針方用自己的前綴（ni:），教材針方才是 tb:/tbmod:
      const id = rx.id.startsWith('RX-NH')
        ? `ni:${rx.id}`
        : rx.mod ? `tbmod:${rx.id}` : `tb:${rx.id}`;
      this.openRxTab(id);
      const el = document.querySelector('.rx-tb'); el?.scrollIntoView({ behavior: 'auto', block: 'start' });
      return;
    }
    let p = this.atlas.byId.get(h);
    if (!p) { const c = this.atlas.codes.find((x) => x.code.toLowerCase() === h.toLowerCase()); if (c) p = this.atlas.byId.get(c.ids.find((x) => x.endsWith('_L')) || c.ids[0]); }
    if (p && p !== this.sel) {
      document.getElementById('explore')!.scrollIntoView({ behavior: 'auto' });
      this.select(p, true, animate);
    }
  }
  private bindPage() {
    window.addEventListener('hashchange', () => this.applyHash(true));
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement).tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;
      if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault(); this.search.input.focus(); this.search.input.select();
        return;
      }
      if (typing) return;
      if (e.key === 'Escape' && this.sel) { this.select(null); return; }
      if (this.sel && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (document.activeElement === document.body || document.activeElement === this.v.canvas)) {
        const n = this.neighbours(this.sel)[e.key === 'ArrowLeft' ? 'prev' : 'next'];
        if (n) { e.preventDefault(); this.select(n, true); }
      }
    });
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', () => this.applyTheme());
  }
  applyTheme() {
    const dark = isDark();
    this.v.setTheme({ dark, ink: themeInk(), skin: '#e6d8c6' });
    const cs = getComputedStyle(document.documentElement);
    this.v.setBackdrop(cs.getPropertyValue('--stage-1').trim() || '#fbf8f2', cs.getPropertyValue('--stage-2').trim() || '#e9e2d5', dark ? 0.6 : 1);
  }
  static viewDirs() { return VIEW_DIR; }
}

// page-wide controls that work with or without the 3D explorer
export function bindChrome(onTheme: () => void) {
  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang as Lang)));
  onLang((l) => document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === l))));
  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === getLang())));
  $('#theme-btn').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    if (next === sys) { delete document.documentElement.dataset.theme; try { localStorage.removeItem('acu361.theme'); } catch { /* storage unavailable */ } }
    else { document.documentElement.dataset.theme = next; try { localStorage.setItem('acu361.theme', next); } catch { /* storage unavailable */ } }
    onTheme();
  });
  const top = $('#topbar');
  const onScroll = () => top.classList.toggle('solid', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // copy buttons and code tabs in the page
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const src = document.getElementById(b.dataset.copy!); if (!src) return;
    if (await copyText(src.textContent || '')) flash(b, t().copied);
  }));
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.tabs [role="tab"]')];
  const activate = (tab: HTMLButtonElement) => {
    for (const x of tabs) {
      const on = x === tab; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')!)!.hidden = !on;
    }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; activate(n); n.focus(); e.preventDefault();
    });
  });
}
