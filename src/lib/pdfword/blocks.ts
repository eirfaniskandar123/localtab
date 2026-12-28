/** The parts of a page: columns, lines, tables and pictures, in reading order. */
import type { PBox, PPage, PPicture, PWord } from "./page";
import { type Grid, type GridCell, isLight, ruledTables, segments } from "./tables";

/** Words that stand next to each other on one line. */
export interface Frag {
  words: PWord[];
  x: number;
  x2: number;
  y: number;
  size: number;
}
export interface Line {
  t: "line";
  frags: Frag[];
  x: number;
  x2: number;
  y: number;
  size: number;
  top: number;
  bottom: number;
}
export interface TableItem {
  t: "table";
  grid: Grid;
  x: number;
  x2: number;
  top: number;
  bottom: number;
}
export interface PictureItem {
  t: "picture";
  x: number;
  x2: number;
  top: number;
  bottom: number;
  /** A picture of the file, or a part of the page to draw. */
  from: PPicture | "page";
  /** Only these drawing orders, without the text. */
  only?: ReadonlySet<number>;
  /** The drawing orders it's made of. */
  ops?: number[];
  /** PDF.js's names for the photos in it. */
  photos?: (string | object)[];
  page: number;
  /** Its words, for people who can't see it. */
  alt?: string;
}
/** A line across the text. */
export interface RuleItem {
  t: "rule";
  x: number;
  x2: number;
  top: number;
  bottom: number;
  w: number;
  color: string;
}
export type Item = Line | TableItem | PictureItem | RuleItem;
export interface Column {
  x: number;
  x2: number;
  items: Item[];
}
/** A strip of the page with one or more columns. */
export interface Band {
  cols: Column[];
}

const upOf = (size: number) => size * 0.75;
const downOf = (size: number) => size * 0.22;

/** Small raised or lowered letters go to the line of the words beside them. */
export function setLevels(words: PWord[]) {
  const s = words.toSorted((a, b) => a.y - b.y);
  const small: [PWord, number][] = [];
  s.forEach((w, i) => {
    let best: PWord | undefined;
    let how = Infinity;
    for (const dir of [1, -1])
      for (let k = i + dir; k >= 0 && k < s.length && Math.abs(s[k].y - w.y) < 16; k += dir) {
        const v = s[k];
        const dy = v.y - w.y;
        if (v.size < w.size * 1.2 || Math.abs(dy) < v.size * 0.06 || dy > v.size * 0.62 || dy < -v.size * 0.35) continue;
        const gap = v.x > w.x ? v.x - w.x - w.w : w.x - v.x - v.w;
        if (gap > -1.5 && gap < v.size * 0.3 && gap < how) {
          best = v;
          how = gap;
        }
      }
    if (best) {
      w.vert = best.y > w.y ? "super" : "sub";
      small.push([w, best.y]);
    }
  });
  // The next small word after one that was moved goes with it.
  for (const [w, y] of small) {
    for (const v of s) if (!v.vert && v.size === w.size && Math.abs(v.y - w.y) < 0.2 && v.x >= w.x + w.w - 1 && v.x - w.x - w.w < w.size * 0.9 && !s.some((u) => !u.vert && u !== v && u.size > v.size * 1.2 && Math.abs(u.y - v.y) < 0.2)) small.push([v, y]), (v.vert = w.vert);
    w.y = y;
  }
}

/** Whether there's a space between two words of a line. */
export const spaced = (a: PWord, b: PWord) => {
  const gap = b.x - a.x - a.w;
  const size = Math.min(a.vert ? Infinity : a.size, b.vert ? Infinity : b.size, Math.max(a.size, b.size));
  return b.glue ? gap > size * 0.17 : gap > size * 0.05 || gap < -size;
};

export function fragsOf(words: PWord[]): Frag[] {
  const rows: PWord[][] = [];
  for (const w of words.toSorted((a, b) => a.y - b.y || a.x - b.x)) {
    let r: PWord[] | undefined;
    for (let i = rows.length - 1; i >= 0 && w.y - rows[i][0].y < 4; i--) if (Math.abs(w.y - rows[i].at(-1)!.y) < Math.max(0.6, Math.min(w.size, rows[i][0].size) * 0.12)) { r = rows[i]; break; }
    if (r) r.push(w);
    else rows.push([w]);
  }
  const out: Frag[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const gaps = row.slice(1).map((w, i) => w.x - row[i].x - row[i].w).filter((g) => g > 0.5).toSorted((a, b) => a - b);
    const usual = gaps.length >= 4 ? gaps[gaps.length >> 1] : 0;
    let cur: PWord[] = [];
    const flush = () => {
      if (cur.length) out.push(frag(cur));
      cur = [];
    };
    for (const w of row) {
      const last = cur.at(-1);
      if (last && w.x - last.x - last.w > Math.max(Math.max(w.size, last.size) * 0.95, usual * 2.2)) flush();
      cur.push(w);
    }
    flush();
  }
  return out;
}
const frag = (words: PWord[]): Frag => {
  const main = words.filter((w) => !w.vert);
  const by = new Map<number, number>();
  for (const w of main.length ? main : words) by.set(w.size, (by.get(w.size) ?? 0) + w.s.length);
  return { words, x: words[0].x, x2: Math.max(...words.map((w) => w.x + w.w)), y: (main[0] ?? words[0]).y, size: [...by].toSorted((a, b) => b[1] - a[1])[0][0] };
};

export function lineOf(frags: Frag[]): Line {
  frags.sort((a, b) => a.x - b.x);
  const size = frags.toSorted((a, b) => b.x2 - b.x - a.x2 + a.x)[0].size;
  const y = frags[0].y;
  return { t: "line", frags, x: frags[0].x, x2: Math.max(...frags.map((f) => f.x2)), y, size, top: Math.min(...frags.map((f) => f.y - upOf(f.size))), bottom: Math.max(...frags.map((f) => f.y + downOf(f.size))) };
}

/** Fragments on the same height put into lines. */
export function linesOf(frags: Frag[]): Line[] {
  const rows: Frag[][] = [];
  for (const f of frags.toSorted((a, b) => a.y - b.y)) {
    const r = rows.at(-1);
    if (r && f.y - r[0].y < Math.max(1, Math.min(f.size, r[0].size) * 0.2) && !r.some((g) => g.x < f.x2 - 1 && g.x2 > f.x + 1)) r.push(f);
    else rows.push([f]);
  }
  return rows.map(lineOf);
}

const textOf = (f: Frag) => f.words.map((w) => w.s).join(" ");

/** Curves, slanted lines and what belongs to them, as pictures cut from the page. */
/** The bars of a chart: they stand on one line, are equally thick and differ in length, with no words in them. */
function barsOf(boxes: PBox[], frags: Frag[]): Set<PBox> {
  const out = new Set<PBox>();
  const full = boxes.filter((b) => b.fill && !isLight(b.fill) && b.w > 3 && b.h > 3);
  if (full.length < 3) return out;
  const empty = full.filter((b) => !frags.some((f) => f.x < b.x + b.w - 1 && f.x2 > b.x + 1 && f.y - f.size * 0.3 > b.y && f.y - f.size * 0.3 < b.y + b.h && f.words.length > 1));
  const look = (foot: (b: PBox) => number, thick: (b: PBox) => number, long: (b: PBox) => number) => {
    const rows = new Map<number, PBox[]>();
    for (const b of empty) {
      const k = Math.round(foot(b) / 1.5);
      rows.set(k, [...(rows.get(k) ?? []), b]);
    }
    for (const [k, row] of rows) {
      const near = [...row, ...(rows.get(k + 1) ?? [])];
      for (const a of row) {
        const same = near.filter((b) => Math.abs(thick(b) - thick(a)) < 1);
        if (same.length >= 3 && new Set(same.map((b) => Math.round(long(b) / 2))).size >= 3) for (const b of same) out.add(b);
      }
    }
  };
  look((b) => b.y + b.h, (b) => b.w, (b) => b.h);
  look((b) => b.x, (b) => b.h, (b) => b.w);
  return out;
}

/** A line round most of the page, or right across it. */
const isFrame = (p: PPage, b: PBox) => !p.art.includes(b) && ((!b.fill && b.w * b.h > p.w * p.h * 0.35) || (b.h < 3 && b.w > p.w * 0.8) || (b.w < 3 && b.h > p.h * 0.5));

function drawings(p: PPage, boxes: PBox[], frags: Frag[]): { areas: PictureItem[]; used: Set<PBox>; words: Set<PWord>; back: PBox[] } {
  const used = new Set<PBox>();
  const words = new Set<PWord>();
  const bars = barsOf(boxes, frags);
  const back: PBox[] = [];
  if (!p.art.length && !bars.size) return { areas: [], used, words, back };
  const arts = new Set(p.art);
  const parts = [...p.art, ...boxes].filter((b) => !(b.w > p.w * 0.9 && b.h > p.h * 0.5) && !isFrame(p, b)).map((b) => ({ x: b.x, y: b.y, x2: b.x + b.w, y2: b.y + b.h, n: 1, art: arts.has(b) || bars.has(b) ? 1 : 0, src: [b] }));
  if (parts.length > 6000) return { areas: [], used, words, back };
  // Parts that touch or nearly touch grow into one.
  let again = true;
  let list = parts;
  while (again) {
    again = false;
    const next: typeof parts = [];
    list.sort((a, b) => a.y - b.y);
    for (const a of list) {
      const hit = next.find((b) => a.x < b.x2 + 7 && a.x2 > b.x - 7 && a.y < b.y2 + 7 && a.y2 > b.y - 7);
      if (hit) {
        hit.x = Math.min(hit.x, a.x);
        hit.y = Math.min(hit.y, a.y);
        hit.x2 = Math.max(hit.x2, a.x2);
        hit.y2 = Math.max(hit.y2, a.y2);
        hit.n += a.n;
        hit.art += a.art;
        hit.src.push(...a.src);
        again = true;
      } else next.push(a);
    }
    list = next;
  }
  const small = boxes.filter((b) => b.w > 8 && b.h > 5 && b.w < p.w * 0.4 && b.h < p.h * 0.12);
  const alone = small.length > 400 ? [] : small.filter((b) => !small.some((o) => o !== b && (Math.abs(o.x - b.x) > 1 || Math.abs(o.y - b.y) > 1) && o.x < b.x + b.w + 1 && o.x + o.w > b.x - 1 && o.y < b.y + b.h + 1 && o.y + o.h > b.y - 1));
  const inBox = new Set(frags.filter((f) => alone.some((b) => b.x < f.x + 1 && b.x + b.w > f.x2 - 1 && b.y < f.y - f.size * 0.4 && b.y + b.h > f.y - 1)));
  const isPlan = (a: (typeof parts)[number]) => {
    const inside = frags.filter((f) => f.x2 > a.x && f.x < a.x2 && f.y - f.size * 0.3 > a.y && f.y - f.size * 0.3 < a.y2);
    return inside.length > 4 && inside.filter((f) => inBox.has(f)).length > inside.length * 0.6;
  };
  // Strands of one diagram that stand side by side, and the pieces between them.
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.src.length || !isPlan(a)) continue;
    for (let k = 0; k < list.length; k++) {
      const b = list[k];
      if (b === a || !b.src.length || b.x > a.x2 + 40 || b.x2 < a.x - 40 || b.y > a.y2 + 12 || b.y2 < a.y - 12 || (b.y2 - b.y > 30 && !isPlan(b))) continue;
      // Text of the page between them keeps them apart.
      const [x, x2, y, y2] = [Math.min(a.x, b.x), Math.max(a.x2, b.x2), Math.min(a.y, b.y), Math.max(a.y2, b.y2)];
      if (frags.some((f) => f.words.length > 6 && f.x2 > x && f.x < x2 && f.y > y && f.y - f.size * 0.6 < y2)) continue;
      Object.assign(a, { x, x2, y, y2, n: a.n + b.n, art: a.art + b.art });
      a.src.push(...b.src);
      b.src = [];
      k = -1;
    }
  }
  const areas: PictureItem[] = [];
  for (const a of list) {
    if (!a.src.length) continue;
    if (!a.art || (a.x2 - a.x < 9 && a.y2 - a.y < 9)) continue;
    const inside = frags.filter((f) => f.x2 > a.x && f.x < a.x2 && f.y - f.size * 0.3 > a.y && f.y - f.size * 0.3 < a.y2);
    const letters = inside.reduce((s, f) => s + textOf(f).length, 0);
    const long = inside.filter((f) => f.words.length > 7).length;
    // Words in small boxes that stand apart from each other: a diagram, however many words it has.
    const plan = isPlan(a);
    // A coloured band from edge to edge, like the top of a cover: its text stays text.
    if (!plan && inside.length && inside.length < 12 && a.src.some((b) => b.fill && !isLight(b.fill) && b.w > p.w * 0.95 && b.h > 40)) {
      back.push(...a.src);
      continue;
    }
    // A frame with rounded corners round ordinary text isn't a drawing.
    if (!plan && (a.art <= 4 && (long > 1 || letters > 160))) continue;
    if (!plan && long > 3 && letters > a.art * 12) continue;
    const each = inside.map((f) => f.words.length).toSorted((x, y) => x - y)[inside.length >> 1] ?? 0;
    if (!plan && letters > 250 && (each >= 3 || (a.y2 - a.y) * (a.x2 - a.x) > p.w * p.h * 0.6)) continue;
    if (a.art <= 2 && letters > 0 && a.n <= 3 && inside.every((f) => f.x > a.x - 1 && f.x2 < a.x2 + 1) && letters > 24) continue;
    // Names beside the axes belong to it.
    if (a.art > 2 || a.n > 8)
      for (let again2 = true; again2; ) {
        again2 = false;
        for (const f of frags) {
          if (inside.includes(f) || f.words.length > 5 || f.x2 - f.x > Math.max(90, (a.x2 - a.x) * 0.5)) continue;
          if (f.x2 > a.x - 9 && f.x < a.x2 + 9 && f.y > a.y - 4 && f.y - f.size * 0.7 < a.y2 + 5 && f.size < 10.5 || (plan && f.y > a.y - 14 && f.y < a.y + 2 && f.x > a.x - 9 && f.x2 < a.x2 + 9 && f.words.length < 6)) {
            inside.push(f);
            a.x = Math.min(a.x, f.x);
            a.x2 = Math.max(a.x2, f.x2);
            a.y = Math.min(a.y, f.y - upOf(f.size));
            a.y2 = Math.max(a.y2, f.y + downOf(f.size));
            again2 = true;
          }
        }
      }
    for (const w of p.turned) if (w.x > a.x - 16 && w.x < a.x2 + 16 && w.y > a.y - 16 && w.y < a.y2 + 16) { a.x = Math.min(a.x, w.x - w.size); a.x2 = Math.max(a.x2, w.x); words.add(w); }
    for (const f of inside) {
      for (const w of f.words) words.add(w);
      a.x = Math.min(a.x, f.x);
      a.x2 = Math.max(a.x2, f.x2);
    }
    for (const b of a.src) used.add(b);
    areas.push({ t: "picture", x: Math.max(0, a.x - 1.5), x2: Math.min(p.w, a.x2 + 1.5), top: Math.max(0, a.y - 1.5), bottom: Math.min(p.h, a.y2 + 1.5), from: "page", page: p.n, ops: a.src.map((b) => b.op) });
  }
  return { areas, used, words, back };
}

export interface PageParts {
  page: PPage;
  frags: Frag[];
  tables: TableItem[];
  pictures: PictureItem[];
  /** A picture behind everything. */
  behind: PictureItem[];
  rules: RuleItem[];
  /** Tall lines between columns: where they stand, from top to bottom. */
  walls: Wall[];
}
interface Wall {
  x: number;
  top: number;
  bottom: number;
}

/** Small empty squares are boxes to tick. They become signs in the text. */
function tickBoxes(p: PPage, words: PWord[]): Set<PBox> {
  const out = new Set<PBox>();
  const list = p.boxes.filter((b) => b.stroke && (!b.fill || isLight(b.fill)) && b.w >= 5 && b.w <= 14 && Math.abs(b.w - b.h) < 1.6);
  if (!list.length || list.length > 200) return out;
  for (const b of list) {
    if (out.has(b)) continue;
    const twins = p.boxes.filter((o) => o !== b && Math.abs(o.x - b.x) < 1.5 && Math.abs(o.y - b.y) < 1.5 && Math.abs(o.w - b.w) < 3 && Math.abs(o.h - b.h) < 3);
    // Boxes in a row that touch are for single letters.
    if (p.boxes.some((o) => o !== b && !twins.includes(o) && Math.max(o.w, o.h) < 30 && Math.min(o.w, o.h) > 3 && o.x <= b.x + b.w + 1.5 && o.x + o.w >= b.x - 1.5 && Math.abs(o.y - b.y) < 2)) continue;
    const inside = words.filter((w) => w.x + w.w / 2 > b.x && w.x + w.w / 2 < b.x + b.w && w.y - w.size * 0.3 > b.y && w.y - w.size * 0.3 < b.y + b.h);
    if (inside.some((w) => !/^[xX✓✔✕✖✗✘●■\uf0fc\uf0fb]$/.test(w.s))) continue;
    const drawn = p.art.some((a) => a.x > b.x - 2 && a.x + a.w < b.x + b.w + 2 && a.y > b.y - 2 && a.y + a.h < b.y + b.h + 2);
    const mid = b.y + b.h / 2;
    const beside = words.filter((w) => !inside.includes(w) && w.y > mid - 1 && w.y - w.size * 0.8 < mid && Math.min(Math.abs(w.x - b.x - b.w), Math.abs(b.x - w.x - w.w)) < 40).toSorted((u, v) => Math.abs(u.x - b.x) - Math.abs(v.x - b.x))[0];
    const sign = inside.some((w) => /[✓✔\uf0fc]/.test(w.s)) ? "☑" : inside.length || drawn ? "☒" : "☐";
    for (const w of inside) words.splice(words.indexOf(w), 1);
    words.push({ s: sign, x: b.x, y: beside?.y ?? b.y + b.h * 0.9, w: b.w, size: Math.round(Math.min(b.w * 1.15, (beside?.size ?? 12) * 1.15)), font: TICK, color: b.stroke === "FFFFFF" ? "000000" : b.stroke! });
    out.add(b);
    for (const t of twins) out.add(t);
  }
  return out;
}
/** A large first letter that reaches down into the next lines goes back to its word. */
function dropCaps(words: PWord[]): PWord[] {
  const out = new Set<PWord>();
  for (const w of words) {
    if (!/^["“‘]?\p{Lu}$/u.test(w.s)) continue;
    const top = w.y - w.size * 0.68;
    const right = w.x + w.w;
    const beside = words.filter((v) => v !== w && v.size < w.size / 1.7 && v.x > right - w.size * 0.12 && v.x - right < w.size * 0.4 && v.y > top && v.y < w.y + v.size * 0.4).toSorted((a, b) => a.y - b.y);
    const first = beside[0];
    if (!first || Math.abs(first.y - first.size * 0.68 - top) > first.size * 0.6 || w.y - first.y < first.size * 0.7) continue;
    const near = first.x - right < first.size * 0.5;
    first.s = w.s + (near ? "" : " ") + first.s;
    for (const v of beside) if (!words.some((u) => u !== w && Math.abs(u.y - v.y) < 1 && u.x < v.x && u.x > right - 2)) (v.w += v.x - w.x), (v.x = w.x);
    out.add(w);
  }
  return out.size ? words.filter((w) => !out.has(w)) : words;
}

/** Words that run up or down in a cell, as if the cell were turned. */
function turnCells(p: PPage, grids: Grid[], used: Set<PWord>) {
  if (!p.turned.length) return;
  for (const g of grids)
    for (const c of g.cells) {
      if (c.words.length) continue;
      const [x, x2, y, y2] = [g.xs[c.col], g.xs[c.col + c.cols], g.ys[c.row], g.ys[c.row + c.rows]];
      const mine = p.turned.filter((w) => w.x > x - 1 && w.x < x2 + 1 && w.y > y - 1 && w.y < y2 + 1 && Math.abs(Math.abs(w.turn ?? 0) - Math.PI / 2) < 0.05);
      if (!mine.length) continue;
      const up = mine[0].turn! < 0;
      c.turn = up ? "up" : "down";
      c.words = mine.map((w) => ({ ...w, x: up ? y2 - w.y : w.y - y, y: up ? w.x - x : x2 - w.x }));
      for (const w of mine) used.add(w);
    }
}

const TICK = { family: "MS Gothic", bold: false, italic: false, raw: "MSGothic" };

/** Finds tables, drawings and pictures, and gives words their underlines and colours. */
export function takeApart(p: PPage): PageParts {
  const words = dropCaps(p.words.filter((w) => w.x > -2 && w.x < p.w + 2 && w.y > 0 && w.y < p.h + w.size));
  const ticks = tickBoxes(p, words);
  setLevels(words);
  const squares = p.boxes.filter((b) => !ticks.has(b));
  const art = drawings(ticks.size ? { ...p, art: p.art.filter((a) => ![...ticks].some((b) => a.x > b.x - 2 && a.x + a.w < b.x + b.w + 2 && a.y > b.y - 2 && a.y + a.h < b.y + b.h + 2)) } : p, squares, fragsOf(words));
  const boxes = squares.filter((b) => !art.used.has(b) && !art.back.includes(b));
  let left = words.filter((w) => !art.words.has(w));
  const used = new Set<PBox>();
  const grids = ruledTables(p, boxes, left, used).map(refine).filter((g) => {
    // A tall frame beside other text is a column of its own, not a table.
    const [x, x2, y, y2] = [g.xs[0], g.xs.at(-1)!, g.ys[0], g.ys.at(-1)!];
    if (g.cells.length > 1 || y2 - y < p.h * 0.35 || x2 - x > p.w * 0.5) return true;
    return new Set(left.filter((w) => (w.x > x2 || w.x + w.w < x) && w.y > y && w.y < y2).map((w) => Math.round(w.y))).size < 6;
  });
  turnCells(p, grids, art.words);
  const taken = new Set(grids.flatMap((g) => g.cells.flatMap((c) => c.words)));
  const tables = grids.map((grid): TableItem => ({ t: "table", grid, x: grid.xs[0], x2: grid.xs.at(-1)!, top: grid.ys[0], bottom: grid.ys.at(-1)! }));
  left = left.filter((w) => !taken.has(w));
  decorate(p, boxes, words, used);
  const rest = segments(p, boxes.filter((b) => !used.has(b)));
  const rules = rest.h.filter((s) => s.b - s.a > 24 && s.w < 8 && !/^F[EF]F[EF]F[EF]$/.test(s.color)).map((s): RuleItem => ({ t: "rule", x: s.a, x2: s.b, top: s.at - s.w / 2, bottom: s.at + s.w / 2, w: s.w, color: s.color }));
  const pictures: PictureItem[] = [...art.areas];
  const behind: PictureItem[] = [];
  const walled: PictureItem[] = [];
  const walls: Wall[] = boxes.filter((b) => !used.has(b) && b.w < 3 && b.h > p.h * 0.25).map((b) => ({ x: b.x + b.w / 2, top: b.y, bottom: b.y + b.h }));
  for (const q of p.pictures) {
    const item: PictureItem = { t: "picture", x: Math.max(0, q.x), x2: Math.min(p.w, q.x + q.w), top: Math.max(0, q.y), bottom: Math.min(p.h, q.y + q.h), from: q, page: p.n };
    if (item.x2 - item.x < 3 || item.bottom - item.top < 3) continue;

    const covered = left.filter((w) => w.x + w.w / 2 > item.x && w.x + w.w / 2 < item.x2 && w.y - w.size / 3 > item.top && w.y - w.size / 3 < item.bottom).length;
    if (covered > 3 || (item.x2 - item.x) * (item.bottom - item.top) > p.w * p.h * 0.85) behind.push(item);
    else pictures.push(item);
  }
  for (const item of pictures.filter((q) => q.x2 - q.x < 12 && q.bottom - q.top > p.h * 0.3)) {
    walls.push({ x: (item.x + item.x2) / 2, top: item.top, bottom: item.bottom });
    pictures.splice(pictures.indexOf(item), 1);
    walled.push(item);
  }
  panels(p, boxes, left, used);
  // Large coloured shapes under the text become one picture behind it, with text that stands at an angle.
  const under = [...boxes, ...p.art].filter((b) => !used.has(b) && !art.used.has(b) && b.fill && b.w > 6 && b.h > 6);
  const seen = under.filter((b) => !isLight(b.fill!) && (b.w * b.h > p.w * p.h * 0.004 || under.length > 60));
  const shown = under.filter((b) => seen.includes(b) || (isLight(b.fill!) && seen.some((s) => s.op < b.op && s.x < b.x + b.w && s.x + s.w > b.x && s.y < b.y + b.h && s.y + s.h > b.y)));
  // A line round the page, and a line between its columns.
  shown.push(...art.back.filter((b) => !shown.includes(b)));
  shown.push(...boxes.filter((b) => !used.has(b) && !shown.includes(b) && ((b.stroke && !b.fill && b.w > p.w * 0.6 && b.h > p.h * 0.6) || (b.w < 3 && b.h > p.h * 0.25))));
  const loose = p.turned.filter((w) => !art.words.has(w) && w.ops).map((w) => {
    const [dx, dy] = [Math.cos(w.turn!) * w.w, Math.sin(w.turn!) * w.w];
    const s = w.size;
    return { x: Math.min(w.x, w.x + dx) - s, y: Math.min(w.y, w.y + dy) - s, w: Math.abs(dx) + 2 * s, h: Math.abs(dy) + 2 * s, op: w.ops![0], ops: w.ops! };
  });
  for (const q of walled) {
    const ops = q.ops ?? [(q.from as PPicture).op];
    loose.push({ x: q.x, y: q.top, w: q.x2 - q.x, h: q.bottom - q.top, op: ops[0], ops });
  }
  if (shown.length || behind.length || p.shades.length || loose.length) {
    const all = [...shown, ...loose, ...behind.map((b) => ({ x: b.x, y: b.top, w: b.x2 - b.x, h: b.bottom - b.top, op: (b.from as PPicture).op }))];
    const x = p.shades.length ? 0 : Math.max(0, Math.min(...all.map((b) => b.x)));
    const top = p.shades.length ? 0 : Math.max(0, Math.min(...all.map((b) => b.y)));
    const item: PictureItem = { t: "picture", x, top, x2: p.shades.length ? p.w : Math.min(p.w, Math.max(...all.map((b) => b.x + b.w))), bottom: p.shades.length ? p.h : Math.min(p.h, Math.max(...all.map((b) => b.y + b.h))), from: "page", page: p.n, only: new Set([...all.map((b) => b.op), ...loose.flatMap((b) => b.ops), ...p.shades].map((i) => p.ink[i])), photos: behind.map((b) => (b.from as PPicture).id) };
    behind.length = 0;
    if (item.x2 - x > 4 && item.bottom - top > 4) behind.push(item);
  }
  return { page: p, frags: fragsOf(left), tables, pictures: joinPictures(pictures), behind, rules, walls };
}

/** Coloured panels under whole lines of text, such as a title bar or a block of code. */
function panels(p: PPage, boxes: PBox[], words: PWord[], used: Set<PBox>) {
  for (const b of boxes) {
    if (used.has(b) || !b.fill || b.fill === "pattern" || isLight(b.fill) || b.w < p.w * 0.25 || b.h < 7 || b.h > p.h * 0.6) continue;
    const on = words.filter((w) => w.y > b.y && w.y - w.size * 0.6 < b.y + b.h && w.x + w.w > b.x && w.x < b.x + b.w);
    if (!on.length || on.some((w) => w.x < b.x - 2 || w.x + w.w > b.x + b.w + 2 || w.y > b.y + b.h + 1)) continue;
    // Other boxes or pictures on it make it a design of its own.
    if ([...boxes, ...p.pictures, ...p.art].some((o) => o !== b && o.w > 3 && o.h > 3 && o.x < b.x + b.w - 2 && o.x + o.w > b.x + 2 && o.y < b.y + b.h - 2 && o.y + o.h > b.y + 2 && !("fill" in o && (o.fill === b.fill || (o.op < b.op && isLight(o.fill ?? "FFFFFF")))))) continue;
    const ys = [...new Set(on.map((w) => Math.round(w.y)))].toSorted((u, v) => u - v);
    const size = Math.max(...on.map((w) => w.size));
    if (ys.slice(1).some((y, i) => y - ys[i] > size * 2.6) || ys[0] - b.y > size * 2.6 || b.y + b.h - ys.at(-1)! > size * 2.2) continue;
    for (const w of on) w.panel = b.fill;
    used.add(b);
  }
}

/** One picture is often stored as strips. */
function joinPictures(list: PictureItem[]): PictureItem[] {
  const out: PictureItem[] = [];
  for (const a of list.toSorted((x, y) => x.top - y.top || x.x - y.x)) {
    const hit = out.find((b) => (Math.abs(a.x - b.x) < 1.5 && Math.abs(a.x2 - b.x2) < 1.5 && a.top - b.bottom < 1.2 && a.top - b.bottom > -3) || (Math.abs(a.top - b.top) < 1.5 && Math.abs(a.bottom - b.bottom) < 1.5 && Math.abs(a.x - b.x2) < 1.2) || (b.x < a.x2 - 2 && b.x2 > a.x + 2 && b.top < a.bottom - 2 && b.bottom > a.top + 2));
    if (hit) {
      hit.x = Math.min(hit.x, a.x);
      hit.x2 = Math.max(hit.x2, a.x2);
      hit.top = Math.min(hit.top, a.top);
      hit.bottom = Math.max(hit.bottom, a.bottom);
      hit.from = "page";
    } else out.push({ ...a });
  }
  return out;
}

/** Underlines, lines through words, and colour behind them. */
function decorate(p: PPage, boxes: PBox[], words: PWord[], used: Set<PBox>) {
  const { h, fills } = segments(p, boxes.filter((b) => !used.has(b) || Math.min(b.w, b.h) < 3));
  for (const s of h) {
    const taken = used.has(s.src);
    for (const w of words) {
      if (w.x + w.w < s.a + 0.5 || w.x > s.b - 0.5) continue;
      const cover = Math.min(w.x + w.w, s.b) - Math.max(w.x, s.a);
      if (cover < w.w * 0.6 || s.w > w.size * 0.2) continue;
      const d = s.at - w.y;
      if (d > w.size * 0.02 && d < w.size * 0.3 && !taken) w.underline = true;
      else if (d < -w.size * 0.15 && d > -w.size * 0.42) w.strike = true;
      else continue;
      if (s.b - s.a < p.w * 0.5 || words.some((v) => v !== w && Math.abs(v.y - w.y) < 1 && v.x > s.a - 1 && v.x + v.w < s.b + 2 && v.x + v.w > s.b - 4)) used.add(s.src);
    }
  }
  for (const b of fills) {
    if (used.has(b) || !b.fill || isLight(b.fill)) continue;
    const on = words.filter((w) => w.x > b.x - 2 && w.x + w.w < b.x + b.w + 2 && w.y < b.y + b.h && w.y - w.size * 0.5 > b.y - 1);
    if (!on.length || b.h > Math.max(...on.map((w) => w.size)) * 2.4) continue;
    for (const w of on) if (b.fill !== w.color) w.back = b.fill;
    used.add(b);
  }
}

interface Solid {
  x: number;
  x2: number;
  top: number;
  bottom: number;
  item?: Item;
  frag?: Frag;
}

/** Cuts a page, or a part of one, into strips and columns. */
export function bandsOf(parts: Pick<PageParts, "frags" | "tables" | "pictures" | "rules"> & { walls?: Wall[] }, width: number): Band[] {
  const solids: Solid[] = [
    ...parts.frags.map((f) => ({ x: f.x, x2: f.x2, top: f.y - upOf(f.size), bottom: f.y + downOf(f.size), frag: f })),
    ...[...parts.tables, ...parts.pictures, ...parts.rules].map((t) => ({ x: t.x, x2: t.x2, top: t.top, bottom: t.bottom, item: t as Item })),
  ];
  return cut(solids, width, 0, parts.walls ?? []);
}

function cut(solids: Solid[], width: number, depth: number, walls: Wall[]): Band[] {
  if (!solids.length) return [];
  const s = solids.toSorted((a, b) => a.top + a.bottom - b.top - b.bottom);
  const g = depth < 4 ? gutter(s, width, walls) : null;
  if (!g) {
    const x = Math.min(...s.map((q) => q.x));
    const x2 = Math.max(...s.map((q) => q.x2));
    const lines = linesOf(s.flatMap((q) => (q.frag ? [q.frag] : [])));
    const items: Item[] = [...lines, ...s.flatMap((q) => (q.item ? [q.item] : []))];
    return [{ cols: [{ x, x2, items: items.toSorted((a, b) => (a.t === "line" ? a.y - a.size * 0.3 : (a.top + a.bottom) / 2) - (b.t === "line" ? b.y - b.size * 0.3 : (b.top + b.bottom) / 2)) }] }];
  }
  const above = s.slice(0, g.from);
  const run = s.slice(g.from, g.to);
  const below = s.slice(g.to);
  const L = cut(run.filter((q) => q.x < g.x - 1), width, depth + 1, walls);
  const R = cut(run.filter((q) => q.x >= g.x - 1), width, depth + 1, walls);
  const flat = (b: Band[]): Column[] => (b.length === 1 ? b[0].cols : [{ x: Math.min(...b.flatMap((q) => q.cols.map((c) => c.x))), x2: Math.max(...b.flatMap((q) => q.cols.map((c) => c.x2))), items: b.flatMap((q) => q.cols.flatMap((c) => c.items)) }]);
  return [...cut(above, width, depth, walls), { cols: [...flat(L), ...flat(R)] }, ...cut(below, width, depth, walls)];
}

/** The empty strip between two columns: where the right one starts, and which parts stand beside it. */
function gutter(s: Solid[], width: number, walls: Wall[]): { x: number; from: number; to: number } | null {
  const frags = s.filter((q) => q.frag);
  if (frags.length < 6) return null;
  const min = Math.min(...frags.map((q) => q.x));
  const max = Math.max(...frags.map((q) => q.x2));
  // Where many lines start.
  const starts = new Map<number, number>();
  for (const f of frags) if (f.x > min + (max - min) * 0.12) starts.set(Math.round(f.x / 2), (starts.get(Math.round(f.x / 2)) ?? 0) + 1);
  const list = [...starts].map(([k, n]) => ({ x: k * 2, n: n + (starts.get(k + 1) ?? 0) + (starts.get(k - 1) ?? 0) })).filter((c) => c.n >= 4).toSorted((a, b) => b.n - a.n).slice(0, 12);
  let best: { x: number; from: number; to: number; score: number } | null = null;
  for (const c of list) {
    const x = Math.min(...frags.filter((f) => Math.abs(f.x - c.x) < 3.1).map((f) => f.x));
    let from = 0;
    for (let i = 0; i <= s.length; i++) {
      const q = s[i];
      if (q && !(q.x < x - 1 && q.x2 > x - 5)) continue;
      const run = s.slice(from, i);
      const r = judge(run, x, width, walls);
      if (r && (!best || r.score > best.score)) best = { x, from: from + r.skip, to: i - r.drop, score: r.score };
      from = i + 1;
    }
  }
  return best;
}

const centredIn = (q: Solid, x: number, x2: number) => q.x - x > 12 && Math.abs(q.x - x - x2 + q.x2) < 5;
/** Whether the parts on both sides of x are columns of their own, and not the cells of a table. */
function judge(run: Solid[], x: number, width: number, walls: Wall[]): { score: number; skip: number; drop: number } | null {
  let skip = 0;
  let drop = 0;
  const isRight = (q: Solid) => q.x >= x - 1;
  // A few lines above or below the right column are full-width lines that happen to be short.
  const firstRight = run.findIndex(isRight);
  if (firstRight < 0) return null;
  const topR = Math.min(...run.filter(isRight).map((q) => q.top));
  const lead = run.slice(0, firstRight).filter((q) => q.bottom < topR + 2);
  const lefts = run.filter((q) => !isRight(q)).toSorted((a, b) => a.top - b.top);
  const near = (a: Solid | undefined, b: Solid | undefined) => !!a?.frag && !!b?.frag && b.top - a.bottom < Math.min(a.frag.size, b.frag.size) * 0.75;
  if (lead.length && lead.length <= 3) skip = lead.length;
  const [lx, lx2] = [Math.min(...lefts.map((q) => q.x)), Math.max(...lefts.map((q) => q.x2))];
  // Lines that go straight on into the left column belong to it, and so does a name over its middle.
  while (skip && (near(run[skip - 1], lefts[lefts.indexOf(run[skip - 1]) + 1]) || (centredIn(run[skip - 1], lx, lx2) && skip === lead.length))) skip--;
  const bottomR = Math.max(...run.filter(isRight).map((q) => q.bottom));
  const tail = run.filter((q) => !isRight(q) && q.top > bottomR - 2);
  if (tail.length && tail.length <= 2 && run.length - tail.length > 12 && tail.every((q) => run.indexOf(q) >= run.length - tail.length)) drop = tail.length;
  while (drop && near(lefts[lefts.indexOf(run[run.length - drop]) - 1], run[run.length - drop])) drop--;
  const mid = run.slice(skip, run.length - drop);
  const L = mid.filter((q) => !isRight(q) && q.frag);
  const R = mid.filter((q) => isRight(q) && q.frag);
  if (L.length < 3 || R.length < 3) return null;
  const leftW = x - Math.min(...L.map((q) => q.x)) - 8;
  const rightX2 = Math.max(...R.map((q) => q.x2));
  const rightW = rightX2 - x;
  if (leftW < 40 || rightW < 60) return null;
  const words = (q: Solid) => q.frag!.words.length;
  const long = (a: Solid[], w: number) => a.filter((q) => q.x2 - q.x > w * 0.6 && words(q) >= 3).length / a.length;
  // Fragments of one line on the same side: these are cells or tabs.
  const mates = (a: Solid[]) => a.filter((q) => a.some((o) => o !== q && Math.abs(o.frag!.y - q.frag!.y) < 1)).length / a.length;
  const prose = L.length >= 4 && R.length >= 4 && long(L, leftW) > 0.45 && long(R, rightW) > 0.45 && mates(L) < 0.3;
  const few = L.length < R.length ? L : R;
  const many = few === L ? R : L;
  const met = few.filter((q) => many.some((o) => Math.abs(o.frag!.y - q.frag!.y) < 1.2)).length / few.length;
  // Lines that don't stand at the same height belong to texts of their own.
  const own = few.length >= 4 && met < 0.5 && mates(L) < 0.35 && Math.max(long(L, leftW), long(R, rightW)) > 0.3 && Math.min(leftW, rightW) > width * 0.12;
  // A tall line between them says it plainly.
  const [t, e] = [Math.min(...mid.map((q) => q.top)), Math.max(...mid.map((q) => q.bottom))];
  const wall = few.length >= 3 && met < 0.8 && mates(L) < 0.35 && walls.some((w) => w.x < x && w.x > Math.max(...L.map((q) => q.x2)) - 2 && Math.min(w.bottom, e) - Math.max(w.top, t) > (e - t) * 0.6);
  if (!prose && !own && !wall) return null;
  return { score: Math.min(L.length, R.length) * (prose ? 2 : 1), skip, drop };
}

const SIGNS = /[=∑∏∫√±×÷≤≥≈≠∞∂∇⎛-⎭{}|∈⋅→]/;
/** Fractions, roots and tall brackets can't be typed as lines of text. They stay as pictures. */
export function formulas(col: Column, page: number): Column {
  const items = [...col.items];
  const out: Item[] = [];
  const prose = (l: Line) => l.frags.some((f) => f.words.filter((w) => /^\p{L}{3,}[,.;:]?$/u.test(w.s) && !w.font.symbol && !w.font.italic).length > 3);
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    if (a.t !== "line" || prose(a)) {
      out.push(a);
      continue;
    }
    let k = i;
    let bottom = a.bottom;
    let stacked = 0;
    const lines: Line[] = [a];
    while (k + 1 < items.length) {
      const b = items[k + 1];
      if (b.t === "rule" && b.top < bottom + 3 && b.x2 - b.x < (col.x2 - col.x) * 0.6) k++;
      else if (b.t === "line" && !prose(b) && b.top < bottom - Math.min(b.size, a.size) * 0.28) {
        lines.push(b);
        bottom = Math.max(bottom, b.bottom);
        stacked++;
        k++;
      } else break;
    }
    const words = lines.flatMap((l) => l.frags.flatMap((f) => f.words));
    const maths = words.filter((w) => w.font.symbol || SIGNS.test(w.s)).length;
    const above = items[i - 1];
    if (!stacked || maths < 2 || words.length > 90 || words.length < 4 || (above?.t === "line" && above.bottom > lines[0].top + a.size * 0.6)) {
      out.push(a);
      continue;
    }
    const use = lines;
    const y = Math.max(Math.min(...use.map((l) => l.top)) - 2, above ? above.bottom - 1 : 0);
    const next = items[k + 1];
    const y2 = Math.min(Math.max(...use.map((l) => l.bottom)) + 2, next ? Math.max(next.top + 1, bottom) : 1e9);
    out.push({ t: "picture", x: Math.min(...use.map((l) => l.x)) - 1.5, x2: Math.max(...use.map((l) => l.x2)) + 1.5, top: y, bottom: y2, from: "page", page, alt: use.map((l) => l.frags.map(textOf).join(" ")).join(" ") });
    i = k;
  }
  return { ...col, items: out };
}

/** Tables without lines: rows whose parts stand under each other. */
export function spacedTables(col: Column, body: number): Column {
  const out: Item[] = [];
  let run: Line[] = [];
  const flush = () => {
    if (run.length) out.push(...findRows(run, body, col));
    run = [];
  };
  for (const it of col.items) {
    if (it.t === "line") {
      if (run.length && it.top - run.at(-1)!.bottom > Math.max(24, it.size * 2.4)) flush();
      run.push(it);
    } else if (it.t === "rule" && run.length) run.push(lineStub(it));
    else {
      flush();
      out.push(it);
    }
  }
  flush();
  return { ...col, items: out };
}
const stubs = new WeakMap<Line, RuleItem>();
const lineStub = (r: RuleItem): Line => {
  const l: Line = { t: "line", frags: [], x: r.x, x2: r.x2, y: r.bottom, size: 0, top: r.top, bottom: r.bottom };
  stubs.set(l, r);
  return l;
};
const DOTS = /[.…_·]{4,}|(\. ){4,}|^[.…_]+$/;

/** Numbers in narrow columns stand so close that their gaps look like spaces. The strips that stay empty over many lines tell. */
function regap(run: Line[]): Line[] {
  const out = [...run];
  const figure = (w: PWord) => /^([-+−(]?[\d.,%$€£/*-]+\)?%?|[*.–—-])$/.test(w.s);
  const mostly = (l: Line) => { const w = l.frags.flatMap((f) => f.words); return w.length > 1 && w.filter(figure).length >= w.length * 0.5; };
  for (let i = 0; i < run.length; ) {
    if (!mostly(run[i])) {
      i++;
      continue;
    }
    let strips: [number, number][] = [];
    let k = i;
    let best = 0;
    let keep: [number, number][] = [];
    for (; k < run.length; k++) {
      const w = run[k].frags.flatMap((f) => f.words);
      if (w.length < 2) break;
      const gaps = w.slice(1).flatMap((x, n): [number, number][] => (x.x - w[n].x - w[n].w > 2.5 ? [[w[n].x + w[n].w, x.x]] : []));
      strips = k === i ? gaps : strips.flatMap(([a, b]) => gaps.flatMap(([c, d]): [number, number][] => (Math.min(b, d) - Math.max(a, c) > 3 ? [[Math.max(a, c), Math.min(b, d)]] : [])));
      if (!strips.length) break;
      best = k + 1;
      keep = strips;
    }
    const rows = run.slice(i, best);
    const words = rows.flatMap((l) => l.frags.flatMap((f) => f.words));
    const figures = words.filter(figure).length;
    if (rows.length >= 4 && figures > words.length * 0.6) {
      rows.forEach((l, n) => {
        const frags: PWord[][] = [[]];
        for (const w of l.frags.flatMap((f) => f.words)) {
          const last = frags.at(-1)!.at(-1);
          if (last && (keep.some(([a, b]) => last.x + last.w <= a + 0.5 && w.x >= b - 0.5) || w.x - last.x - last.w > w.size * 0.95)) frags.push([]);
          frags.at(-1)!.push(w);
        }
        out[i + n] = lineOf(frags.map(frag));
      });
      // The names above the columns.
      for (let n = i - 1; n >= Math.max(0, i - 3) && run[n].frags.length && run[n + 1].top - run[n].bottom < run[n].size * 1.2 && !mostly(run[n]); n--) {
        const w = run[n].frags.flatMap((f) => f.words);
        if (w.length < 2) break;
        const frags: PWord[][] = [[]];
        const mid = keep.map(([a, b]) => (a + b) / 2);
        const colOf = (q: PWord) => mid.filter((m) => m < q.x + q.w / 2).length;
        for (const q of w) {
          const last = frags.at(-1)!.at(-1);
          if (last && (colOf(last) !== colOf(q) || q.x - last.x - last.w > q.size * 0.95)) frags.push([]);
          frags.at(-1)!.push(q);
        }
        if (frags.length < 2) break;
        out[n] = lineOf(frags.map(frag));
      }
      i = best;
    } else i++;
  }
  return out;
}

/** Cells that stand close look like one piece of text. The empty strips of the rows above tell where to cut it. */
function splitAt(l: Line, cuts: [number, number][]): Line {
  let hit = false;
  const frags = l.frags.flatMap((f) => {
    const out: PWord[][] = [[]];
    for (const w of f.words) {
      const last = out.at(-1)!.at(-1);
      if (last && w.x - last.x - last.w > w.size * 0.42 && cuts.some(([a, b]) => Math.min(b, w.x) - Math.max(a, last.x + last.w) > 2)) {
        out.push([]);
        hit = true;
      }
      out.at(-1)!.push(w);
    }
    return out.length > 1 ? out.map(frag) : [f];
  });
  return hit ? lineOf(frags) : l;
}

function findRows(list: Line[], body: number, col: Column): Item[] {
  const run = regap(list);
  const back = (l: Line): Item => stubs.get(l) ?? l;
  const many = (l: Line) => l.frags.length > 1 && !l.frags.some((f) => DOTS.test(textOf(f)));
  const out: Item[] = [];
  let i = 0;
  while (i < run.length) {
    if (!many(run[i])) {
      out.push(back(run[i++]));
      continue;
    }
    // As far as the rows keep the same empty strips.
    let best = 0;
    let bestCuts: number[] = [];
    let cuts: [number, number][] = gapsOf([run[i]]);
    let multi = 0;
    let lastMulti = i;
    for (let k = i; k < run.length; k++) {
      const l = run[k];
      if (l.frags.length) {
        if (k > i && many(l) && cuts.length > 1 && narrow(cuts, l).length < cuts.length) {
          const cutUp = splitAt(l, cuts);
          if (cutUp !== l && narrow(cuts, cutUp).length === cuts.length) run[k] = cutUp;
        }
        const next = k === i ? cuts : narrow(cuts, run[k]);
        if (!next.length) break;
        if (!many(l) && k - lastMulti > 4 && !(cuts.length === 1 && l.x >= cuts[0][1] - 1)) break;
        // One long line across is ordinary text again.
        cuts = next;
        if (many(l)) {
          multi++;
          lastMulti = k;
          const named = cuts.length === 1 && multi >= 2 && run.slice(i, k + 1).every((q) => !many(q) || /:$/.test(textOf(q.frags[0])));
          const strong = named || (cuts.length >= 2 ? multi >= 3 : multi >= 4);
          if (strong) {
            best = k + 1;
            bestCuts = cuts.map(([a, b]) => (a + b) / 2);
          }
        }
      }
    }
    if (best && worth(run.slice(i, best), bestCuts, body)) {
      const rows = run.slice(i, best).filter((l) => l.frags.length);
      // Lines without a first cell belong to the row above.
      const tail = run.slice(best);
      while (tail.length && tail[0].frags.length === 1 && tail[0].x > bestCuts[0] && tail[0].top - rows.at(-1)!.bottom < 4) {
        rows.push(tail.shift()!);
        best++;
      }
      out.push(gridOf(rows, bestCuts, run.slice(i, best).flatMap((l) => stubs.get(l) ?? []), col));
      i = best;
    } else out.push(back(run[i++]));
  }
  return out;
}
const gapsOf = (l: Line[]): [number, number][] => l[0].frags.slice(1).map((f, k) => [l[0].frags[k].x2, f.x] as [number, number]).filter(([a, b]) => b - a > 5);
/** The strips that a line leaves empty. */
const narrow = (cuts: [number, number][], l: Line) => {
  const out: [number, number][] = [];
  for (const [a, b] of cuts) {
    let [p, q] = [a, b];
    let hit = false;
    for (const f of l.frags) {
      if (f.x2 <= p || f.x >= q) continue;
      if (f.x <= p && f.x2 >= q) hit = true;
      else if (f.x > p) q = f.x;
      else p = f.x2;
    }
    if (!hit && q - p > 5) out.push([p, q]);
  }
  return out;
};

function worth(rows: Line[], cuts: number[], body: number) {
  const lines = rows.filter((l) => l.frags.length);
  const cell = (l: Line, k: number) => l.frags.filter((f) => f.x > (cuts[k - 1] ?? -1) && f.x < (cuts[k] ?? 1e9));
  const full = lines.filter((l) => l.frags.length > 1).length;
  if (full < lines.length * 0.4 && !(cuts.length === 1 && lines.filter((l) => l.frags.length > 1).every((l) => /:$/.test(textOf(l.frags[0]))))) return false;
  // List signs and numbers in front of lines are not a column.
  const first = lines.flatMap((l) => cell(l, 0)).map(textOf);
  if (cuts.length === 1 && first.filter((t) => t.length < 3 || /^[(\[]?(\d{1,3}(\.\d{1,3})*|[a-z]|[ivxl]+)[.)\]:]{0,2}$/i.test(t)).length > first.length * 0.7) return false;
  for (let k = 0; k <= cuts.length; k++) { const c = lines.flatMap((l) => cell(l, k)).map(textOf); if (c.length && c.every((t) => /^[-–—:•=]+$/.test(t))) return false; }
  // Every column needs an edge that its cells share.
  let good = 0;
  for (let k = 0; k <= cuts.length; k++) {
    const c = lines.flatMap((l) => cell(l, k));
    if (!c.length) return false;
    const share = (at: (f: Frag) => number) => Math.max(...c.map((f) => c.filter((o) => Math.abs(at(o) - at(f)) < 1.5).length)) / c.length;
    if (Math.max(share((f) => f.x), share((f) => f.x2), share((f) => (f.x + f.x2) / 2)) > 0.6) good++;
  }
  return good >= cuts.length && body > 0;
}

/** Rows of a drawn table that hold several rows and columns without lines between them. */
function refine(g: Grid): Grid {
  const R = g.ys.length - 1;
  const strips: { r: number; cuts: number[]; lines: Line[] }[] = [];
  /** Words on both sides of a cut are cells of their own. */
  const split = (f: Frag, cuts: number[]): Frag[] => {
    const out: PWord[][] = [[]];
    for (const w of f.words) {
      const last = out.at(-1)!.at(-1);
      if (last && cuts.some((c) => last.x + last.w <= c + 1 && w.x >= c - 1)) out.push([]);
      out.at(-1)!.push(w);
    }
    return out.map(frag);
  };
  for (let r = 0; r < R; r++) {
    const cells = g.cells.filter((c) => c.row <= r && c.row + c.rows > r);
    if (cells.some((c) => c.rows > 1)) continue;
    const cuts: number[] = [];
    for (const c of cells) {
      if (c.words.length < 6) continue;
      const lines = linesOf(fragsOf(c.words));
      const col: Column = { x: g.xs[c.col], x2: g.xs[c.col + c.cols], items: lines };
      const t = spacedTables(col, 1).items;
      const best = t.filter((i): i is TableItem => i.t === "table");
      const inside = best.reduce((n, b) => n + b.grid.cells.reduce((s, q) => s + q.words.length, 0), 0);
      if (best.length === 1 && inside > c.words.length * 0.6) cuts.push(...best[0].grid.xs.slice(1, -1));
    }
    if (cuts.length) strips.push({ r, cuts, lines: linesOf(fragsOf(cells.flatMap((c) => c.words)).flatMap((f) => split(f, cuts))) });
  }
  if (!strips.length) return g;
  // One set of columns for the whole table.
  const near = (list: number[], x: number) => list.findIndex((v) => Math.abs(v - x) < 6);
  const xs = [...g.xs];
  for (const s of strips) for (const x of s.cuts) if (near(xs, x) < 0) xs.push(x);
  xs.sort((a, b) => a - b);
  const at = (x: number) => { const i = near(xs, x); return i < 0 ? xs.findIndex((v) => v >= x) : i; };
  const ys: number[] = [g.ys[0]];
  const cells: GridCell[] = [];
  const start: number[] = [];
  for (let r = 0; r < R; r++) {
    start[r] = ys.length - 1;
    const s = strips.find((q) => q.r === r);
    const mine = g.cells.filter((c) => c.row === r);
    if (!s) {
      ys.push(g.ys[r + 1]);
      continue;
    }
    const lines = s.lines;
    lines.forEach((l, i) => {
      const row = ys.length - 1;
      const top = i === 0;
      const last = i === lines.length - 1;
      ys.push(last ? g.ys[r + 1] : (l.bottom + lines[i + 1].top) / 2);
      for (const c of mine) {
        const from = at(g.xs[c.col]);
        const to = at(g.xs[c.col + c.cols]);
        const inner = l.frags.flatMap((f) => (f.x > g.xs[c.col] - 3 && f.x < g.xs[c.col + c.cols] ? [f] : []));
        const use = [from, ...xs.map((_, k) => k).filter((k) => k > from && k < to && near(s.cuts, xs[k]) >= 0), to];
        for (let k = 0; k < use.length - 1; ) {
          let e = k + 1;
          while (e < use.length - 1 && inner.some((f) => f.x < xs[use[e]] - 1 && f.x >= xs[use[k]] - 3 && f.x2 > xs[use[e]] + 3)) e++;
          cells.push({ row, col: use[k], rows: 1, cols: use[e] - use[k], back: c.back, words: inner.filter((f) => f.x >= xs[use[k]] - 3 && (e === use.length - 1 || f.x < xs[use[e]] - 1) && (k === 0 || f.x >= xs[use[k]] - 1)).flatMap((f) => f.words), ...(top && c.top && { top: c.top }), ...(last && c.bottom && { bottom: c.bottom }), ...(k === 0 && c.left && { left: c.left }), ...(e === use.length - 1 && c.right && { right: c.right }) });
          k = e;
        }
      }
    });
  }
  start[R] = ys.length - 1;
  for (const c of g.cells) {
    if (strips.some((s) => s.r === c.row)) continue;
    const from = at(g.xs[c.col]);
    cells.push({ ...c, row: start[c.row], rows: start[c.row + c.rows] - start[c.row], col: from, cols: at(g.xs[c.col + c.cols]) - from });
  }
  return { xs, ys, cells: cells.toSorted((a, b) => a.row - b.row || a.col - b.col), how: "ruled" };
}

function gridOf(lines: Line[], cuts: number[], rules: RuleItem[], col: Column): TableItem {
  const x = Math.min(...lines.map((l) => l.x));
  const x2 = Math.max(...lines.map((l) => l.x2));
  const xs = [Math.min(x, col.x), ...cuts, x2 + 7];
  // A row starts where the first cell has text, or where more than one cell has.
  const rows: Line[][] = [];
  const pitch = lines.slice(1).map((l, i) => l.y - lines[i].y).toSorted((a, b) => a - b);
  const tight = pitch.length ? pitch[0] : 0;
  const apart = pitch.some((d) => d > tight * 1.25);
  lines.forEach((l, i) => {
    const one = l.frags.length === 1 && l.x > cuts[0];
    const ruled = i > 0 && rules.some((r) => r.top > lines[i - 1].y - 1 && r.bottom < l.y);
    const near = i > 0 && l.y - lines[i - 1].y < tight * 1.12 + 0.5;
    if (rows.length && !ruled && ((one && l.y - lines[i - 1].y < tight * 1.25 + 1) || (near && apart && l.frags.length < Math.max(2, rows.at(-1)![0].frags.length) && tight < l.size * 1.45))) rows.at(-1)!.push(l);
    else rows.push([l]);
  });
  const ys = [lines[0].top - 1];
  for (let r = 1; r < rows.length; r++) ys.push((rows[r - 1].at(-1)!.bottom + rows[r][0].top) / 2);
  ys.push(lines.at(-1)!.bottom + 1);
  const cells: GridCell[] = [];
  const lineAt = (y: number) => {
    const r = rules.find((q) => Math.abs((q.top + q.bottom) / 2 - y) < 6);
    return r && { w: r.w, color: r.color };
  };
  rows.forEach((row, r) => {
    let c = 0;
    while (c < xs.length - 1) {
      // One line over several columns.
      const over = row.flatMap((l) => l.frags).filter((f) => f.x < xs[c + 1] && f.x2 > xs[c]);
      let c2 = c + 1;
      while (c2 < xs.length - 1 && over.some((f) => f.x2 > xs[c2] + 3)) c2++;
      cells.push({ row: r, col: c, rows: 1, cols: c2 - c, words: row.flatMap((l) => l.frags.filter((f) => f.x >= xs[c] - 1 && f.x < xs[c2]).flatMap((f) => f.words)), top: lineAt(ys[r]), bottom: lineAt(ys[r + 1]) });
      c = c2;
    }
  });
  return { t: "table", grid: { xs, ys, cells, how: "spaced" }, x: xs[0], x2: xs.at(-1)!, top: ys[0], bottom: ys.at(-1)! };
}
