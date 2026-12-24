import type { Atlas } from '../data';
import { MERIDIAN, MERIDIANS, meridianName } from '../palette';
import { getLang, t } from '../i18n';
import { foldZh, zhDisplay, zhLangAttr, isZh } from './zh';
import { searchPrescriptions } from './prescriptions';
import { TEXTBOOK_RX } from './rx-textbook';
import { rxTitle } from './rx-index';

type Code = Atlas['codes'][number];
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s\-_'’·.]/g, '');

export function searchCodes(atlas: Atlas, q: string, limit = 40): Code[] {
  const raw = q.trim(); if (!raw) return [];
  const f = fold(raw);
  // 繁體輸入先折回簡體，資料本身仍是簡體，不動資料檔
  const zq = foldZh(raw);
  const codeQ = f.replace(/^([a-z]+)0+(\d)/, '$1$2');
  const scored: [number, Code][] = [];
  for (const c of atlas.codes) {
    const code = c.code.toLowerCase(), py = fold(c.pinyin);
    let s = -1;
    if (code === codeQ) s = 100;
    else if (/^[a-z]+$/.test(codeQ) && c.meridian.toLowerCase() === codeQ) s = 90 - c.index / 100;
    else if (code.startsWith(codeQ) && /\d/.test(codeQ)) s = 85 - c.index / 100;
    else if (py === f) s = 80;
    else if (py.startsWith(f)) s = 70;
    else if (c.zh === zq) s = 78;
    else if (c.zh.includes(zq)) s = 66;
    else if (f.length >= 3 && py.includes(f)) s = 55;
    else {
      const m = MERIDIAN.get(c.meridian)!;
      if (f.length >= 3 && (fold(m.en).startsWith(f) || m.zh.includes(zq))) s = 40 - c.index / 100;
    }
    if (s >= 0) scored.push([s, c]);
  }
  scored.sort((a, b) => b[0] - a[0] || MERIDIANS.findIndex((m) => m.code === a[1].meridian) - MERIDIANS.findIndex((m) => m.code === b[1].meridian) || a[1].index - b[1].index);
  return scored.slice(0, limit).map((x) => x[1]);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
function hl(text: string, q: string) {
  const raw = q.trim(); if (!raw) return esc(text);
  const i = text.toLowerCase().indexOf(raw.toLowerCase());
  if (i < 0) return esc(text);
  return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + raw.length))}</mark>${esc(text.slice(i + raw.length))}`;
}

export class SearchBox {
  readonly el: HTMLElement;
  readonly input: HTMLInputElement;
  private list: HTMLUListElement;
  private items: Code[] = [];
  private active = -1;

  constructor(private atlas: Atlas, private onPick: (code: Code) => void, private onPickRx: (id: string) => void,
    private extraRx: () => { id: string; name: string }[] = () => [],
    private extraRef: () => { id: string; name: string }[] = () => [],
    private onPickRef: (id: string) => void = () => {},
    private extraPt: () => { id: string; name: string; code?: string; lineageName?: string }[] = () => [],
    private onPickPt: (id: string) => void = () => {},
    private onPickPtGroup: (code: string) => void = () => {}) {
    this.el = document.createElement('div');
    this.el.className = 'search';
    this.el.innerHTML = `<label class="search-box"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>
      <span class="visually-hidden" data-t="search"></span>
      <input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-results" autocomplete="off" spellcheck="false" enterkeyhint="search">
      <kbd aria-hidden="true">/</kbd></label>
      <ul class="results" id="search-results" role="listbox" hidden></ul>`;
    this.input = this.el.querySelector('input')!;
    this.list = this.el.querySelector('ul')!;
    this.input.addEventListener('input', () => this.update());
    this.input.addEventListener('focus', () => { if (this.input.value) this.update(); });
    this.input.addEventListener('keydown', (e) => this.key(e));
    this.input.addEventListener('blur', () => setTimeout(() => this.close(), 120));
    this.list.addEventListener('mousedown', (e) => e.preventDefault());
    this.list.addEventListener('click', (e) => {
      const grpli = (e.target as HTMLElement).closest('li[data-exgrp]') as HTMLElement | null;
      if (grpli) { this.onPickPtGroup(grpli.dataset.exgrp!); return; }
      const ptli = (e.target as HTMLElement).closest('li[data-pt]') as HTMLElement | null;
      if (ptli) { this.onPickPt(ptli.dataset.pt!); return; }
      const refli = (e.target as HTMLElement).closest('li[data-ref]') as HTMLElement | null;
      if (refli) { this.onPickRef(refli.dataset.ref!); return; }
      const rxli = (e.target as HTMLElement).closest('li[data-rx]') as HTMLElement | null;
      if (rxli) { this.onPickRx(rxli.dataset.rx!); return; }
      const li = (e.target as HTMLElement).closest('li[data-i]') as HTMLElement | null;
      if (li) this.choose(+li.dataset.i!);
    });
    this.relabel();
  }
  relabel() {
    this.input.placeholder = t().searchPlaceholder;
    this.input.setAttribute('aria-label', t().search);
    if (!this.list.hidden) this.update();
  }
  private update() {
    const q = this.input.value;
    this.items = searchCodes(this.atlas, q);
    this.active = this.items.length ? 0 : -1;
    if (!q.trim()) { this.close(); return; }
    const zh = isZh(getLang());
    const zhq = foldZh(q); // 中文列用折疊後的字串標記，繁體輸入也能高亮
    const lang = getLang();
    const rxf = fold(foldZh(q)); // 針方名為簡體，查詢先折繁→簡再比對
    const rxHits = [
      ...searchPrescriptions(rxf, foldZh).map((rx) => ({ id: `rx:${rx.id}`, name: rx.name })),
      ...this.extraRx()
        .filter((x) => fold(foldZh(x.name)).includes(rxf))
        .map((x) => ({ id: `custom:${x.id}`, name: x.name })),
    ];
    // 教材針方：病名、證型、科別、頁碼、穴碼任一命中（兩個字以上才查，免得太寬）；
    // 輸入是穴名時，先用穴位搜尋結果換成穴碼，再查含該穴的方
    const hitCode = this.items.find((c) => fold(c.zh) === foldZh(q) || fold(c.code) === rxf)?.code;
    const tbHits = rxf.length >= 2
      ? TEXTBOOK_RX.filter((r) => (hitCode && [...r.main, ...r.adjunct].includes(hitCode)) || fold(
        `${r.disease} ${r.pattern} ${r.section} p.${r.page} ${r.main.join(' ')} ${r.adjunct.join(' ')}`,
      ).includes(rxf)).slice(0, 8)
      : [];
    // 人工標註的參考點：名稱含查詢字，或直接查「參考點／ref」時全列
    const refQ = foldZh(q).trim();
    // 「参考点」在繁中輸入下折疊後可能是「参考點」（考、點不在針灸字表），兩種都認
    const refAll = /^(参考点|參考點|参考點|ref|referencepoint)$/.test(refQ);
    // 自訂穴（含門派穴）：名稱、代號、門派名任一命中即列出
    const needle = fold(foldZh(q));
    const ptHits = needle
      ? this.extraPt().filter((x) => fold(foldZh(`${x.name} ${x.code ?? ''} ${x.lineageName ?? ''}`)).includes(needle))
      : [];
    // 多點穴組：同一教材穴碼在站上有兩個以上落點（八邪八點、十宣十點、夾脊十七對…），
    // 先把「整組」列成一條，點一條就一次顯示整組；逐點明細排在後面。
    const grpBase = (nm: string) => nm.split(/[·・]/)[0].replace(/[左右]$/, '');
    const grpMap = new Map<string, { name: string; n: number }>();
    for (const x of ptHits) {
      if (!x.code) continue;
      const g = grpMap.get(x.code) ?? { name: grpBase(x.name), n: 0 };
      g.n += 1;
      grpMap.set(x.code, g);
    }
    const grpHits = [...grpMap.entries()].filter(([, g]) => g.n > 1);
    const grpHtml = grpHits.map(([code, g]) =>
      `<li class="rx-result pt-result pt-group" role="option" data-exgrp="${esc(code)}">` +
      `<span class="rx-badge pt-badge">${esc(t().groupPt.replace('{n}', String(g.n)))}</span>` +
      `<span class="nm">${esc(lang === 'en' ? code : zhDisplay(g.name, lang))}<i class="pt-code">${esc(code)}</i></span></li>`).join('');
    const refHits = this.extraRef()
      .filter((x) => refAll || fold(foldZh(x.name)).includes(foldZh(q)))
      .map((x) => ({ id: x.id, name: x.name }));
    // 已聚合成組的穴，逐點明細只留前十二筆，避免夾脊四十六點把清單撐爆
    const ptDetail = grpHits.length ? ptHits.slice(0, 12) : ptHits;
    const ptHtml = ptDetail.map((x) =>
      `<li class="rx-result pt-result" role="option" data-pt="${x.id}"><span class="rx-badge pt-badge">${esc(t().annoLineageBadge)}</span>` +
      `<span class="nm">${esc(lang === 'en' ? x.name : zhDisplay(x.name, lang))}` +
      `${x.code ? `<i class="pt-code">${esc(x.code)}</i>` : ''}` +
      `${x.lineageName ? `<i class="pt-line">${esc(lang === 'en' ? x.lineageName : zhDisplay(x.lineageName, lang))}</i>` : ''}</span></li>`).join('');
    const refHtml = refHits.map((r) =>
      `<li class="rx-result ref-result" role="option" data-ref="${r.id}"><span class="rx-badge ref-badge">Ref</span>` +
      `<span class="nm">${esc(`${t().annoModeRef}-${lang === 'en' ? r.name : zhDisplay(r.name, lang)}`)}</span></li>`).join('');
    const rxHtml = rxHits.map((rx) =>
      `<li class="rx-result" role="option" data-rx="${rx.id}"><span class="rx-badge">Rx</span>` +
      `<span class="nm">${esc(lang === 'en' ? rx.name : zhDisplay(rx.name, lang))}</span></li>`).join('');
    const tbHtml = tbHits.map((r) =>
      `<li class="rx-result tb-result" role="option" data-rx="tb:${r.id}"><span class="rx-badge tb-badge">TB</span>` +
      `<span class="nm">${esc(zhDisplay(rxTitle(r), lang))}<i class="pt-code">p.${esc(r.page)}</i></span></li>`).join('');
    const codeHtml = this.items.map((c, i) => {
      const m = MERIDIAN.get(c.meridian)!;
      return `<li role="option" id="sr-${i}" data-i="${i}" aria-selected="${i === this.active}"><span class="dot" style="background:${m.color}"></span>` +
        `<span class="code">${hl(c.code, q)}</span><span class="nm">${hl(c.pinyin, q)}<i lang="${zhLangAttr(lang)}">${hl(zhDisplay(c.zh, lang), zhq)}</i></span><span class="mer">${zh ? meridianName(c.meridian, lang) : m.code}</span></li>`;
    }).join('');
    // 輸入的是穴名／穴碼時，穴位結果優先，教材方排在其後；其餘情況方在前
    const parts = hitCode
      ? [grpHtml, ptHtml, refHtml, rxHtml, codeHtml, tbHtml]
      : [grpHtml, ptHtml, refHtml, rxHtml, tbHtml, codeHtml];
    const any = this.items.length || rxHits.length || tbHits.length || refHits.length || ptHits.length;
    this.list.innerHTML = any ? parts.join('') : `<li class="empty" role="option" aria-disabled="true">${esc(t().noResults)}</li>`;
    this.list.hidden = false;
    this.input.setAttribute('aria-expanded', 'true');
    this.syncActive();
  }
  private syncActive() {
    this.list.querySelectorAll('li[data-i]').forEach((li, i) => li.setAttribute('aria-selected', String(i === this.active)));
    if (this.active >= 0) {
      this.input.setAttribute('aria-activedescendant', `sr-${this.active}`);
      this.list.querySelector(`#sr-${this.active}`)?.scrollIntoView({ block: 'nearest' });
    } else this.input.removeAttribute('aria-activedescendant');
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (this.list.hidden) this.update();
      if (!this.items.length) return;
      e.preventDefault();
      this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + this.items.length) % this.items.length;
      this.syncActive();
    } else if (e.key === 'Enter') {
      if (this.active >= 0) { e.preventDefault(); this.choose(this.active); }
    } else if (e.key === 'Escape') {
      if (this.input.value) { this.input.value = ''; this.close(); } else this.input.blur();
      e.stopPropagation();
    }
  }
  private choose(i: number) {
    const c = this.items[i]; if (!c) return;
    this.close();
    this.input.value = '';
    this.input.blur();
    this.onPick(c);
  }
  close() { this.list.hidden = true; this.input.setAttribute('aria-expanded', 'false'); this.input.removeAttribute('aria-activedescendant'); }
}
