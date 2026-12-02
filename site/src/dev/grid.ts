// Debug grid overlay. Pure DOM, no 3D logic, no effect unless switched on.
//
//   ?grid=4            cells 4 x 4, labelled "row,column" from the top-left
//   ?grid=4&cell=2,3   additionally outlines one cell
//   ?grid=off          force off even if a cell is given
//
// Cells are 1-based, row first: the top-left cell is 1,1 and the bottom-right
// of a 4 x 4 grid is 4,4. window.acu361Cell(r, c) returns its pixel rectangle,
// which is what a screenshot clip needs.

const RC = /^(\d{1,2}),(\d{1,2})$/;

function parseCell(v: string | null): [number, number] | null {
  if (!v) return null;
  const m = RC.exec(v.trim());
  if (!m) return null;
  const r = Number(m[1]);
  const c = Number(m[2]);
  return r >= 1 && c >= 1 ? [r, c] : null;
}

export function mountGrid(): void {
  const q = new URLSearchParams(location.search);
  const raw = q.get('grid');
  if (!raw || raw === 'off' || raw === '0') return;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2 || n > 8) {
    console.warn(`[grid] grid=${raw} ignored: use an integer from 2 to 8`);
    return;
  }

  const focus = parseCell(q.get('cell'));

  const root = document.createElement('div');
  root.className = 'dbg-grid';
  root.setAttribute('aria-hidden', 'true');
  root.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  root.style.gridTemplateRows = `repeat(${n}, 1fr)`;

  for (let r = 1; r <= n; r++) {
    for (let c = 1; c <= n; c++) {
      const cell = document.createElement('div');
      cell.className = 'dbg-cell';
      cell.dataset.rc = `${r},${c}`;
      const lab = document.createElement('span');
      lab.className = 'dbg-lab';
      lab.textContent = `${r},${c}`;
      cell.append(lab);
      if (focus && focus[0] === r && focus[1] === c) cell.classList.add('is-focus');
      root.append(cell);
    }
  }

  document.body.append(root);

  (window as unknown as { acu361Cell?: (r: number, c: number) => { x: number; y: number; width: number; height: number } | null }).acu361Cell = (
    r: number,
    c: number,
  ) => {
    const el = root.querySelector<HTMLElement>(`.dbg-cell[data-rc="${r},${c}"]`);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) };
  };

  // Which cells does a selector (or a group of selectors) occupy?
  // Returns the cell list, the union rectangle of the matched elements, and the
  // rectangle of the cells they touch — the latter is what a crop should use.
  const cellsFor = (sel: string) => {
    const els = Array.from(document.querySelectorAll(sel));
    const rects = els
      .map((e) => e.getBoundingClientRect())
      .filter((b) => b.width > 0 && b.height > 0);
    if (!rects.length) return null;
    const x0 = Math.min(...rects.map((b) => b.x));
    const y0 = Math.min(...rects.map((b) => b.y));
    const x1 = Math.max(...rects.map((b) => b.x + b.width));
    const y1 = Math.max(...rects.map((b) => b.y + b.height));
    const cells: string[] = [];
    const boxes: number[][] = [];
    for (let r = 1; r <= n; r++) {
      for (let c = 1; c <= n; c++) {
        const cb = root.querySelector<HTMLElement>(`.dbg-cell[data-rc="${r},${c}"]`)!.getBoundingClientRect();
        if (x0 < cb.x + cb.width && x1 > cb.x && y0 < cb.y + cb.height && y1 > cb.y) {
          cells.push(`${r},${c}`);
          boxes.push([Math.round(cb.x), Math.round(cb.y), Math.round(cb.width), Math.round(cb.height)]);
        }
      }
    }
    const cellsRect = [
      Math.min(...boxes.map((b) => b[0])),
      Math.min(...boxes.map((b) => b[1])),
      Math.max(...boxes.map((b) => b[0] + b[2])) - Math.min(...boxes.map((b) => b[0])),
      Math.max(...boxes.map((b) => b[1] + b[3])) - Math.min(...boxes.map((b) => b[1])),
    ];
    return { cells, elementRect: [x0, y0, x1 - x0, y1 - y0].map(Math.round), cellsRect, matched: els.length };
  };

  (window as unknown as { acu361Cells?: (sel: string) => unknown }).acu361Cells = cellsFor;

  // Which cell holds a page pixel (e.g. a projected 3D marker)?
  (window as unknown as { acu361CellAt?: (x: number, y: number) => string | null }).acu361CellAt = (
    x: number,
    y: number,
  ): string | null => {
    for (let r = 1; r <= n; r++) {
      for (let c = 1; c <= n; c++) {
        const cb = root.querySelector<HTMLElement>(`.dbg-cell[data-rc="${r},${c}"]`)!.getBoundingClientRect();
        if (x >= cb.x && x < cb.x + cb.width && y >= cb.y && y < cb.y + cb.height) return `${r},${c}`;
      }
    }
    return null;
  };

  console.info(`[grid] ${n} x ${n}${focus ? `, focus ${focus[0]},${focus[1]}` : ''}`);
}
