import * as THREE from 'three';
import type { Atlas, Point } from '../data';
import { boneName } from '../data';
import { MERIDIANS, MERIDIAN, LAYERS, meridianName, type LayerId } from '../palette';
import { getLang, onLang, setLang, t, type Lang } from '../i18n';
import { SITE_URL } from '../config';
import { Viewer, VIEW_DIR, type View } from '../viewer/viewer';
import { SearchBox, searchCodes } from './search';
import { zhDisplay, zhLangAttr, isZh, toHant } from './zh';
import { locationText, boneZh, mmToCun, MM_PER_CUN } from './bone';
import { nearbyIndices, NEARBY_RADII_CUN } from './nearby';
import { SHU_SUBS, SIMPLE_GROUPS, ENDPOINT_GROUP, codesOfSelection, MER_ZH_SHORT } from './groups';
import { PRESCRIPTIONS, RX_CATEGORIES, rxPoints } from './prescriptions';
import { loadCustomRx, persistCustomRx, mergeCodes, newCustomId, type CustomRx } from './custom-rx';
import { loadDoc, persistDoc, type AnnoDoc } from './annotate';
import type { RingSpec } from '../viewer/group-rings';

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmt = (v: number) => v.toFixed(2);
const mobile = () => matchMedia('(max-width: 760px)').matches;
const coarse = () => matchMedia('(pointer: coarse)').matches;
const AUTO_SKIN = 0.32;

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
  private groupSel: string | null = null; // 特定穴分組/針方選擇 id（'shu'、'shu:LU'、simple id、'rx:<id>'、'custom:<id>'），null＝未選
  private customRx: CustomRx[] = [];
  private draft: string[] = []; // 自訂組合編輯中穴碼
  private annoDoc: AnnoDoc = { version: 1, points: [], throughs: [], groups: [] };
  private annoMode = false; // 表面落點新增標註模式
  private autoSkin = false;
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
    this.v.afterRender.add(() => this.afterRender());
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
    // 首尾穴：28 點，明細帶首/尾角色
    const endpointCodes = ENDPOINT_GROUP.map((p) => p.code);
    const endpointRow = `<li class="grp-row"><button type="button" class="grp-btn" data-grp="endpoints">` +
      `<span data-gname="endpoints"></span><span class="mk">${endpointCodes.length}</span></button>` +
      `<button type="button" class="grp-exp" data-exp="endpoints" aria-expanded="false"></button>${detailOf(endpointCodes, true)}</li>`;
    const groupSection = `<section class="psec grp-sec"><h3><span data-t="groups"></span></h3><ul class="grp-list">` +
      `<li class="grp-row"><button type="button" class="grp-btn" data-grp="shu"><span data-gname="shu"></span><span class="mk">60</span></button>` +
      `<button type="button" class="grp-exp" data-exp="shu" aria-expanded="false"></button><ul class="grp-subs" hidden>${shuRows}</ul></li>` +
      simpleRows + endpointRow + `</ul></section>`;
    // 針方：四類篩選＋針方清單；含透針的方不列平鋪單穴，改按每對透針列起點穴/終點穴（可點選）
    const rxRows = PRESCRIPTIONS.map((rx) => {
      const hasThrough = (rx.through ?? []).length > 0;
      const pointLis = hasThrough ? '' : rx.points.map((c) =>
        `<li><button type="button" class="grp-jump" data-code="${c}"><span data-pname="${c}"></span><span class="mk">${c}</span></button></li>`).join('');
      const extraLis = (rx.extra ?? []).map((e) =>
        `<li><span class="rx-extra">${esc(e.name)}</span><span class="rx-na" data-t="rxNotInModel"></span></li>`).join('');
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
    // 人工標註：V1-2 先做「點表面落一個標記」的最小閉環，清單與編輯留到下一段
    const annoSection = `<section class="psec anno-sec"><h3><span data-t="annoTitle"></span>` +
      `<span class="mk" data-anno-count>${this.annoDoc.points.length}</span></h3>` +
      `<div class="b-row"><button type="button" class="btn anno-mode-btn" data-anno-mode aria-pressed="false" data-t="annoMode"></button></div>` +
      `<p class="anno-hint" data-t="annoHint"></p></section>`;
    this.ui.innerHTML = `
      <aside class="panel" id="panel" aria-label="Controls">
        <div class="panel-head"><b data-t="controls"></b><button type="button" class="icon-btn" data-close-panel data-t-aria="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        ${annoSection}
        ${rxSection}
        ${customSection}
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

    this.search = new SearchBox(this.atlas, (c) => {
      const keepSide = this.sel && this.sel.code === c.code ? this.sel.side : null;
      const id = c.ids.find((x) => keepSide && x.endsWith(`_${keepSide}`)) || c.ids.find((x) => x.endsWith('_L')) || c.ids[0];
      this.select(this.atlas.byId.get(id)!, true);
    }, (rxId) => this.openRx(rxId), () => this.customRx.map((r) => ({ id: r.id, name: r.name })));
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
    $('[data-showall]', this.panel).addEventListener('click', () => { this.isolate = null; this.refresh(); });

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
      }
    };
    this.panel.querySelectorAll<HTMLElement>('.grp-list').forEach((l) => l.addEventListener('click', onGroupClick));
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

    // 人工標註：切換表面落點模式
    $('[data-anno-mode]', this.panel).addEventListener('click', () => this.setAnnoMode(!this.annoMode));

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
    const lang: Lang = getLang();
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
    // 針方名與類別篩選標籤
    this.panel.querySelectorAll<HTMLElement>('[data-rxname]').forEach((e) => {
      const rx = PRESCRIPTIONS.find((p) => p.id === e.dataset.rxname);
      e.textContent = rx ? (lang === 'en' ? rx.name : zhDisplay(rx.name, lang)) : '';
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
    this.panel.querySelectorAll<HTMLElement>('[data-pname]').forEach((e) => {
      const code = e.dataset.pname!;
      const p = this.atlas.points.find((q) => q.code === code)!;
      e.textContent = lang === 'en' ? p.name_pinyin : zhDisplay(p.name_zh, lang);
    });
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
    if (sel.startsWith('rx:')) return rxPoints(sel.slice(3));
    if (sel.startsWith('custom:')) return this.customRx.find((r) => r.id === sel.slice(7))?.codes ?? [];
    return codesOfSelection(sel);
  }

  // ---- 人工標註（V1-2：表面落點＋標記圖層）----
  private setAnnoMode(on: boolean) {
    this.annoMode = on;
    $('[data-anno-mode]', this.panel).setAttribute('aria-pressed', String(on));
    this.v.canvas.classList.toggle('anno-mode', on);
    if (on) { this.select(null); this.v.canvas.focus?.(); }
  }

  private addAnnoPoint(pos: THREE.Vector3) {
    const n = this.annoDoc.points.filter((p) => p.name === '' || p.name.startsWith('未命名')).length + 1;
    const now = Date.now();
    this.annoDoc.points.push({
      id: 'a' + now.toString(36) + Math.random().toString(36).slice(2, 7),
      kind: 'point',
      name: `未命名 ${n}`,
      side: pos.x >= 0 ? 'L' : 'R',
      pos: [pos.x, pos.y, pos.z],
      refs: [],
      note: '',
      source: '',
      hidden: false,
      createdAt: now,
      updatedAt: now,
    });
    persistDoc(this.annoDoc);
    this.renderAnnos();
    this.relabelAnnoCount();
  }

  private renderAnnos() {
    const color = new THREE.Color('#41392f');
    this.v.annoMarkers.set(this.annoDoc.points
      .filter((p) => !p.hidden)
      .map((p) => ({ pos: p.pos, color })));
    this.v.requestRender();
  }

  private relabelAnnoCount() {
    const e = $('[data-anno-count]', this.panel);
    if (e) e.textContent = String(this.annoDoc.points.length);
  }

  // ------------------------------------------------------------------ state -> scene
  refresh() {
    const pts = this.atlas.points, P = this.v.points, dim = this.v.dimColor;
    const c = new THREE.Color();
    // 鄰近模式：只留選取點與同側＋中線的鄰近點，其餘穴位與經脈全部隱藏
    const nearbyOn = this.nearbyRadius > 0 && !!this.sel;
    // 特定穴分組模式：只留組內穴位，其餘穴位與經脈全部隱藏
    const groupOn = this.groupSel !== null;
    let groupCodes: Set<string> | null = null;
    // 規則：超過 5 個穴道且超過 3 條經絡 → 只顯示穴位、隱藏全部經絡，用高對比圓圈標註
    let groupRingMode = false;
    if (groupOn) {
      groupCodes = new Set(this.selectionCodes(this.groupSel!));
      const merOf = (code: string) =>
        (this.atlas.byId.get(`${code}_L`) || this.atlas.byId.get(`${code}_M`) || this.atlas.byId.get(`${code}_R`))!.meridian;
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
    this.sel = p;
    if (!p) this.nearbyRadius = 0; // 關卡後重置，下次開卡從關閉開始
    if (p && this.isolate && p.meridian !== this.isolate) this.isolate = null;
    this.refresh();
    this.card.hidden = !p;
    document.getElementById('explore')!.classList.toggle('card-open', !!p);
    this.updateLens();
    if (p) {
      this.renderCard();
      history.replaceState(null, '', `${location.pathname}${location.search}#${p.id}`);
      if (fly) this.v.focusPoint(p, undefined, animate, mobile() ? this.card.offsetHeight / 2 : 0);
      this.ping(p);
    } else if (/^#[A-Z]{2}\d+_[LRM]$/.test(location.hash)) {
      history.replaceState(null, '', `${location.pathname}${location.search}`);
    }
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
        <dt>${esc(s.nearestBone)}</dt><dd title="${esc(p.nearest_bone)}">${isZh(lang) ? esc(boneZh(p.nearest_bone)) : esc(bone.name) + esc(boneSide)}</dd>
        <dt>${esc(s.boneDistance)}</dt><dd><span class="tnum">${mmToCun(p.bone_distance_mm)} ${lang === 'en' ? 'cun' : '寸'}</span><span class="sub">${esc(s.boneNote)}</span></dd>
        <dt>${esc(s.locTitle)}</dt><dd>${esc(locationText(p.nearest_bone, p.bone_distance_mm, lang))}</dd>
        ${indHtml}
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
    }
  }

  // ------------------------------------------------------------------ canvas interaction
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
      // 標註模式：點人體表面落一個標記，不與穴位選取爭用
      if (this.annoMode) {
        const hit = this.v.hitSurface(px, py);
        if (hit) this.addAnnoPoint(hit.pos);
        return;
      }
      const id = this.v.pick(px, py, type === 'touch' ? 16 : 7);
      if (id >= 0) this.select(this.atlas.points[id], true);
      else if (this.sel && type !== 'touch') this.select(null);
    });
    cv.addEventListener('pointermove', (e) => {
      if (down || e.pointerType === 'touch') return;
      const r = cv.getBoundingClientRect();
      const first = !pending;
      pending = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (first) requestAnimationFrame(() => {
        if (!pending) return; const q = pending; pending = null;
        this.setHover(this.v.pick(q.x, q.y, 4));
      });
    });
    cv.addEventListener('pointerleave', () => { pending = null; this.setHover(-1); });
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
