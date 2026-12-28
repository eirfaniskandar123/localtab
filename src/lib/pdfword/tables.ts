/** Tables drawn with lines or coloured cells. */
import type { PBox, PPage, PWord } from "./page";

export interface Side {
  w: number;
  color: string;
}
export interface GridCell {
  row: number;
  col: number;
  rows: number;
  cols: number;
  back?: string;
  top?: Side;
  bottom?: Side;
  left?: Side;
  right?: Side;
  words: PWord[];
  /** Its text runs up or down. The words then stand as if the cell were turned. */
  turn?: "up" | "down";
}
export interface Grid {
  xs: number[];
  ys: number[];
  cells: GridCell[];
  /** How it was found. */
  how: "ruled" | "spaced";
}

interface Seg {
  /** Along: from a to b. Across: at. */
  at: number;
  a: number;
  b: number;
  w: number;
  color: string;
  /** The edge of a coloured box, not a line. */
  soft?: boolean;
  src: PBox;
}
const THIN = 3.2;
export const isLight = (c: string) => c !== "pattern" && parseInt(c.slice(0, 2), 16) > 250 && parseInt(c.slice(2, 4), 16) > 250 && parseInt(c.slice(4, 6), 16) > 250;

/** Straight lines of the page: those that lie, and those that stand. */
export function segments(p: PPage, boxes: PBox[]) {
  const h: Seg[] = [];
  const v: Seg[] = [];
  const fills: PBox[] = [];
  for (const b of boxes) {
    const color = [b.fill, b.stroke].find((c) => c && c !== "pattern") ?? "000000";
    // A thick line is still a line when it's long.
    const bar = !!b.fill && !b.stroke && Math.min(b.w, b.h) < 7 && Math.max(b.w, b.h) > Math.min(b.w, b.h) * 25;
    const big = b.w > THIN && b.h > THIN && !bar;
    if (big) {
      if (b.w > p.w * 0.97 && b.h > p.h * 0.9) continue;
      if (b.stroke && !(isLight(b.stroke) && !b.fill)) {
        const s = { w: b.lw, color: b.stroke, src: b };
        h.push({ at: b.y, a: b.x, b: b.x + b.w, ...s }, { at: b.y + b.h, a: b.x, b: b.x + b.w, ...s });
        v.push({ at: b.x, a: b.y, b: b.y + b.h, ...s }, { at: b.x + b.w, a: b.y, b: b.y + b.h, ...s });
      }
      if (b.fill && b.fill !== "pattern") fills.push(b);
      continue;
    }
    const thick = Math.max(0.25, b.stroke && !b.fill ? b.lw : Math.min(b.w, b.h) || b.lw);
    if (b.w >= b.h) {
      if (b.w > 1.5) h.push({ at: b.y + b.h / 2, a: b.x, b: b.x + b.w, w: thick, color, src: b });
    } else if (b.h > 1.5) v.push({ at: b.x + b.w / 2, a: b.y, b: b.y + b.h, w: thick, color, src: b });
  }
  return { h: join(h), v: join(v), fills };
}

/** Pieces of one line put back together. */
function join(list: Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of list.toSorted((p, q) => p.at - q.at || p.a - q.a)) {
    let hit: Seg | undefined;
    for (let i = out.length - 1; i >= 0 && s.at - out[i].at < 1.2; i--) if (s.a <= out[i].b + 2 && s.b >= out[i].a - 2 && !!s.soft === !!out[i].soft) hit = out[i];
    if (hit) {
      hit.a = Math.min(hit.a, s.a);
      hit.b = Math.max(hit.b, s.b);
      hit.w = Math.max(hit.w, Math.min(s.w, 6));
    } else out.push({ ...s });
  }
  // Joining can make two pieces touch that didn't before.
  return out.length < list.length && list.length < 4000 ? join(out) : out;
}

const cluster = (a: number[], near: number) => {
  const out: number[][] = [];
  for (const x of a.toSorted((p, q) => p - q)) {
    if (out.length && x - out.at(-1)!.at(-1)! < near) out.at(-1)!.push(x);
    else out.push([x]);
  }
  return out.map((g) => g.reduce((p, q) => p + q, 0) / g.length);
};

/** Tables with lines. `used` gets the boxes that belong to them. */
export function ruledTables(p: PPage, boxes: PBox[], words: PWord[], used: Set<PBox>): Grid[] {
  const { h, v, fills } = segments(p, boxes);
  // Lines right under words underline them, unless they meet a standing line.
  const meets = (a: Seg, b: Seg) => a.at >= b.a - 2.5 && a.at <= b.b + 2.5 && b.at >= a.a - 2.5 && b.at <= a.b + 2.5;
  const H = h.filter((s) => v.some((t) => meets(s, t)) || !underWords(s, words));
  // Coloured boxes side by side or under each other make a table too, without any lines.
  const cells = fills.filter((b) => b.w > 8 && b.h > 6 && b.h < p.h * 0.7);
  const touching = cells.filter((b) => cells.some((c) => c !== b && ((Math.abs(b.x + b.w - c.x) < 2.5 || Math.abs(c.x + c.w - b.x) < 2.5) && Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y) > 4)));
  const soft = { w: 0, color: "", soft: true };
  for (const b of touching.length > 1 ? cells : []) {
    if (!touching.includes(b) && !touching.some((t) => Math.min(t.x + t.w, b.x + b.w) - Math.max(t.x, b.x) > 8 && (Math.abs(t.y - b.y - b.h) < 2.5 || Math.abs(b.y - t.y - t.h) < 2.5))) continue;
    H.push({ at: b.y, a: b.x, b: b.x + b.w, src: b, ...soft }, { at: b.y + b.h, a: b.x, b: b.x + b.w, src: b, ...soft });
    v.push({ at: b.x, a: b.y, b: b.y + b.h, src: b, ...soft }, { at: b.x + b.w, a: b.y, b: b.y + b.h, src: b, ...soft });
  }
  // Lines that touch belong together.
  const all = [...H.map((s) => ({ s, lie: true })), ...v.map((s) => ({ s, lie: false }))];
  const group = all.map((_, i) => i);
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  for (let i = 0; i < H.length; i++) for (let j = 0; j < v.length; j++) if (meets(H[i], v[j])) group[find(i)] = find(H.length + j);
  // Cells drawn as boxes of their own, with a little room between them.
  if (all.length < 3000) {
    const boxed = new Map<number, { x: number; x2: number; y: number; y2: number }>();
    all.forEach(({ s, lie }, i) => {
      const g = find(i);
      const [x, x2, y, y2] = lie ? [s.a, s.b, s.at, s.at] : [s.at, s.at, s.a, s.b];
      const b = boxed.get(g);
      if (b) Object.assign(b, { x: Math.min(b.x, x), x2: Math.max(b.x2, x2), y: Math.min(b.y, y), y2: Math.max(b.y2, y2) });
      else boxed.set(g, { x, x2, y, y2 });
    });
    const list = [...boxed].filter(([, b]) => b.x2 - b.x > 8 && b.y2 - b.y > 6);
    const lap = (a: number, b: number, c: number, d: number) => Math.min(b, d) - Math.max(a, c);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const [g, a] = list[i];
        const [h2, b] = list[j];
        const beside = lap(a.y, a.y2, b.y, b.y2) > 0.7 * Math.min(a.y2 - a.y, b.y2 - b.y) && -lap(a.x, a.x2, b.x, b.x2) > 0 && -lap(a.x, a.x2, b.x, b.x2) < 4.5;
        const under = lap(a.x, a.x2, b.x, b.x2) > 0.7 * Math.min(a.x2 - a.x, b.x2 - b.x) && -lap(a.y, a.y2, b.y, b.y2) > 0 && -lap(a.y, a.y2, b.y, b.y2) < 4.5;
        const [big, small] = a.x2 - a.x > b.x2 - b.x ? [a, b] : [b, a];
        const inside = small.x > big.x && small.x2 < big.x2 && small.y > big.y && small.y2 < big.y2 && ((small.x - big.x < 4.5 && big.x2 - small.x2 < 4.5) || ((small.x - big.x < 4.5 || big.x2 - small.x2 < 4.5) && (small.y - big.y < 4.5 || big.y2 - small.y2 < 4.5)));
        if (beside || under || inside) group[find(g)] = find(h2);
      }
  }
  const groups = new Map<number, typeof all>();
  all.forEach((x, i) => {
    const g = find(i);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(x);
  });
  const out: Grid[] = [];
  for (const g of groups.values()) {
    const gh = g.filter((x) => x.lie).map((x) => x.s);
    const gv = g.filter((x) => !x.lie).map((x) => x.s);
    if (!gh.length || !gv.length || gh.length + gv.length < 3) continue;
    const box = { x: Math.min(...gh.map((s) => s.a), ...gv.map((s) => s.at)), x2: Math.max(...gh.map((s) => s.b), ...gv.map((s) => s.at)), y: Math.min(...gv.map((s) => s.a), ...gh.map((s) => s.at)), y2: Math.max(...gv.map((s) => s.b), ...gh.map((s) => s.at)) };
    const xs = cluster([...gv.map((s) => s.at), box.x, box.x2], 4.6);
    const ys = cluster([...gh.map((s) => s.at), box.y, box.y2], 4.6);
    if (xs.length < 2 || ys.length < 2 || xs.length > 64 || ys.length > 400) continue;
    const inside = words.filter((w) => w.x + w.w / 2 > box.x - 1 && w.x + w.w / 2 < box.x2 + 1 && w.y - w.size * 0.3 > box.y - 1 && w.y - w.size * 0.3 < box.y2 + 1);
    const grid = build(xs, ys, gh, gv, fills, inside);
    if (!grid) continue;
    // A single box is a frame round text. Two or more cells make a table.
    const full = grid.cells.filter((c) => c.words.length);
    if (!full.length) continue;
    if (grid.cells.length < 2) {
      if (grid.cells.length === 1 && box.x2 - box.x < p.w * 0.95 && box.y2 - box.y < p.h * (box.x2 - box.x < p.w * 0.8 ? 0.92 : 0.6)) {
        out.push(grid);
        for (const s of g) used.add(s.s.src);
      }
      continue;
    }
    out.push(grid);
    for (const b of boxes) if (b.x > box.x - 3 && b.x + b.w < box.x2 + 3 && b.y > box.y - 3 && b.y + b.h < box.y2 + 3) used.add(b);
  }
  // Text on a coloured bar, or in a coloured box, is a table of one cell.
  for (const b of cells) {
    if (touching.length > 1 && touching.includes(b)) continue;
    if (isLight(b.fill!) || b.h < 9 || out.some((g) => g.xs[0] < b.x + 3 && g.xs.at(-1)! > b.x + b.w - 3 && g.ys[0] < b.y + 3 && g.ys.at(-1)! > b.y + b.h - 3)) continue;
    const on = words.filter((w) => w.x + w.w / 2 > b.x && w.x + w.w / 2 < b.x + b.w && w.y - w.size * 0.3 > b.y && w.y - w.size * 0.3 < b.y + b.h);
    if (!on.length || on.length > 400) continue;
    const free = Math.max(Math.min(...on.map((w) => w.x)) - b.x, b.x + b.w - Math.max(...on.map((w) => w.x + w.w)));
    const cut = words.some((w) => w.y > b.y + 1 && w.y - w.size * 0.5 < b.y + b.h && ((w.x < b.x - 2 && w.x + w.w > b.x + 3) || (w.x < b.x + b.w - 3 && w.x + w.w > b.x + b.w + 2)));
    if (free < 14 || cut) continue;
    used.add(b);
    out.push({ xs: [b.x, b.x + b.w], ys: [b.y, b.y + b.h], cells: [{ row: 0, col: 0, rows: 1, cols: 1, back: b.fill, words: on }], how: "ruled" });
  }
  // A table inside a cell of another one: the smaller one keeps its words, the larger one goes first.
  const area = (g: Grid) => (g.xs.at(-1)! - g.xs[0]) * (g.ys.at(-1)! - g.ys[0]);
  const sorted = out.toSorted((a, b) => area(b) - area(a));
  return sorted.filter((g, i) => !sorted.slice(0, i).some((o) => g.xs[0] > o.xs[0] - 2 && g.xs.at(-1)! < o.xs.at(-1)! + 2 && g.ys[0] > o.ys[0] - 2 && g.ys.at(-1)! < o.ys.at(-1)! + 2));
}

/** A line just under letters, about as wide as them. */
function underWords(s: Seg, words: PWord[]) {
  const over = words.filter((w) => s.at > w.y - 0.5 && s.at < w.y + Math.max(2.5, w.size * 0.32) && w.x + w.w > s.a + 1 && w.x < s.b - 1);
  if (!over.length) return false;
  return s.a > Math.min(...over.map((w) => w.x)) - 3 && s.b < Math.max(...over.map((w) => w.x + w.w)) + 3;
}

function build(xs: number[], ys: number[], gh: Seg[], gv: Seg[], fills: PBox[], words: PWord[]): Grid | null {
  const C = xs.length - 1;
  const R = ys.length - 1;
  /** Whether a line covers most of one side of a small box of the grid. */
  const on = (list: Seg[], at: number, a: number, b: number) => {
    let sum = 0;
    let best: Seg | undefined;
    for (const s of list) {
      if (Math.abs(s.at - at) > 4) continue;
      const c = Math.min(s.b, b) - Math.max(s.a, a);
      if (c > 0) {
        sum += c;
        if (!best || (best.soft && !s.soft) || (s.w > best.w && !s.soft)) best = s;
      }
    }
    return sum > (b - a) * 0.6 ? best : undefined;
  };
  const top = Array.from({ length: R + 1 }, (_, r) => Array.from({ length: C }, (_, c) => on(gh, ys[r], xs[c], xs[c + 1])));
  const left = Array.from({ length: R }, (_, r) => Array.from({ length: C + 1 }, (_, c) => on(gv, xs[c], ys[r], ys[r + 1])));
  const owner = Array.from({ length: R }, () => Array<number>(C).fill(-1));
  const cells: GridCell[] = [];
  const side = (s?: Seg): Side | undefined => (s && !s.soft && !isLight(s.color) ? { w: s.w, color: s.color } : undefined);
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (owner[r][c] >= 0) continue;
      let c2 = c + 1;
      while (c2 < C && !left[r][c2] && owner[r][c2] < 0) c2++;
      let r2 = r + 1;
      const open = (row: number) => {
        for (let k = c; k < c2; k++) if (top[row][k] || owner[row][k] >= 0) return false;
        for (let k = c + 1; k < c2; k++) if (left[row][k]) return false;
        return true;
      };
      while (r2 < R && open(r2)) r2++;
      const id = cells.length;
      for (let i = r; i < r2; i++) for (let k = c; k < c2; k++) owner[i][k] = id;
      const [x, y, x2, y2] = [xs[c], ys[r], xs[c2], ys[r2]];
      const back = fills.findLast((b) => b.x < x + 3 && b.x + b.w > x2 - 3 && b.y < y + 3 && b.y + b.h > y2 - 3 && !isLight(b.fill!)) ?? fills.findLast((b) => !isLight(b.fill!) && over(b, x, y, x2, y2) > 0.6 * (x2 - x) * (y2 - y));
      cells.push({ row: r, col: c, rows: r2 - r, cols: c2 - c, words: [], back: back?.fill, top: side(top[r][c]), bottom: side(top[r2][c]), left: side(left[r][c]), right: side(left[r][c2]) });
    }
  for (const w of words) {
    const cx = w.x + w.w / 2;
    const cy = w.y - w.size * 0.3;
    let c = xs.findIndex((x, i) => i < C && cx >= x - 1.5 && cx < xs[i + 1] + (i === C - 1 ? 2 : 0));
    let r = ys.findIndex((y, i) => i < R && cy >= y - 1 && cy < ys[i + 1] + (i === R - 1 ? 2 : 0));
    if (c < 0) c = cx < xs[0] ? 0 : C - 1;
    if (r < 0) r = cy < ys[0] ? 0 : R - 1;
    cells[owner[r][c]].words.push(w);
  }
  return tidy({ xs, ys, cells, how: "ruled" });
}
const over = (b: PBox, x: number, y: number, x2: number, y2: number) => Math.max(0, Math.min(b.x + b.w, x2) - Math.max(b.x, x)) * Math.max(0, Math.min(b.y + b.h, y2) - Math.max(b.y, y));

/** Takes away rows and columns that no cell starts or that are only gaps between double lines. */
export function tidy(g: Grid): Grid | null {
  let { xs, ys, cells } = g;
  for (const dir of ["row", "col"] as const) {
    const span = dir === "row" ? "rows" : "cols";
    let at = dir === "row" ? ys : xs;
    for (let i = at.length - 2; i >= 0 && at.length > 2; i--) {
      const size = at[i + 1] - at[i];
      const here = cells.filter((c) => c[dir] <= i && c[dir] + c[span] > i);
      const thin = size < (dir === "row" ? 5 : 4) && here.every((c) => c[span] > 1 || !c.words.length);
      const none = i > 0 && !cells.some((c) => c[dir] === i);
      if (!thin && !none) continue;
      // The gap goes to its neighbour.
      cells = cells.flatMap((c) => {
        if (c[dir] <= i && c[dir] + c[span] > i) return c[span] === 1 ? [] : [{ ...c, [span]: c[span] - 1 }];
        return [c[dir] > i ? { ...c, [dir]: c[dir] - 1 } : c];
      });
      at = i === 0 ? at.filter((_, k) => k !== 1) : at.filter((_, k) => k !== i);
    }
    if (dir === "row") ys = at;
    else xs = at;
  }
  if (!cells.length) return null;
  return { ...g, xs, ys, cells };
}
