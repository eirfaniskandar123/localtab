/** The pages put together into one document. */
import type { Fonts } from "@/lib/word/fonts";
import { type Band, bandsOf, type Column, formulas, fragsOf, type Item, type Line, lineOf, linesOf, type PageParts, type PictureItem, spaced, spacedTables, type TableItem } from "./blocks";
import { bulletSign, type NumFormat, plainSign, romanOf, romanValue } from "./labels";
import { known } from "./fonts";
import type { PPage, PWord } from "./page";
import { type Env, type FBlock, type FCell, type FItem, type FPara, type FTable, firstWord, hadRoom, lineParts, type Look, parasOf, pitchKey, spaceOf, textOfLine, wordsOf } from "./paras";

export interface FSection {
  /** The page of the PDF it starts on, from 0. */
  from: number;
  w: number;
  h: number;
  margin: [number, number, number, number];
  headerAt: number;
  footerAt: number;
  cols: { w: number; gap: number }[];
  start: "nextPage" | "continuous";
  header: { default?: FBlock[]; first?: FBlock[]; even?: FBlock[] };
  footer: { default?: FBlock[]; first?: FBlock[]; even?: FBlock[] };
  titlePage: boolean;
  startNumber?: number;
  numberFormat?: "lowerRoman" | "upperRoman";
  blocks: FBlock[];
}
export interface FNote {
  paras: FPara[];
  /** Its own mark, when the notes aren't numbered one after the other. */
  mark?: string;
}
export interface ListLevel {
  format: NumFormat | "bullet";
  text: string;
  font?: string;
  left: number;
  first: number;
  start: number;
  look?: Look;
  /** A plain space follows the number, and later lines start under it. */
  flush?: boolean;
}
export interface FDoc {
  sections: FSection[];
  lists: { levels: ListLevel[] }[];
  /** Each number line of the file: its list, and where it starts again. */
  nums: { list: number; starts: Map<number, number> }[];
  body: { look: Look; line: number; after: number };
  notes: Map<number, FNote>;
  /** Automatic notes start at this number, or at 1 on every page. */
  noteStart: number;
  noteEachPage: boolean;
  /** Words were cut at line ends. */
  hyphens: boolean;
  evenOdd: boolean;
}

const num = (a: number[]) => a.toSorted((p, q) => p - q);
const median = (a: number[]) => (a.length ? num(a)[a.length >> 1] : 0);

// ---------------------------------------------------------------- headers and footers

interface Bit {
  text: string;
  /** The numbers in it, which may only count along with the pages. */
  n: number[];
  x: number;
  x2: number;
  y: number;
  top: number;
  bottom: number;
  item?: Item;
  line?: Line;
}
function bitsOf(p: PageParts): Bit[] {
  const out: Bit[] = linesOf(p.frags.map((f) => ({ ...f }))).map((l) => ({ n: numbersIn(textOfLine(l)), text: textOfLine(l).replace(/\d+/g, "#").replace(/\b[ivxl]+\b/g, "#"), x: l.x, x2: l.x2, y: l.y, top: l.top, bottom: l.bottom, line: l }));
  for (const t of p.tables) out.push({ n: numbersIn(t.grid.cells.map((c) => c.words.map((w) => w.s).join("")).join("|")), text: "T" + t.grid.cells.map((c) => c.words.map((w) => w.s).join("")).join("|").replace(/\d+/g, "#"), x: t.x, x2: t.x2, y: t.top, top: t.top, bottom: t.bottom, item: t });
  for (const t of [...p.pictures, ...p.rules]) out.push({ n: [], text: t.t + Math.round((t.bottom - t.top) / 3), x: t.x, x2: t.x2, y: t.top, top: t.top, bottom: t.bottom, item: t });
  return out;
}
const numbersIn = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const alike = (a: Bit, b: Bit, step: number) => a.text === b.text && a.n.every((v, i) => v === b.n[i] || b.n[i] - v === step) && Math.abs(a.y - b.y) < 3 && (Math.abs(a.x - b.x) < 3 || Math.abs(a.x2 - b.x2) < 3 || Math.abs(a.x + a.x2 - b.x - b.x2) < 6);

/** What repeats at the top and at the bottom of the pages. */
function findEdges(pages: PageParts[], hints: boolean): { top: Bit[]; bottom: Bit[] }[] {
  const all = pages.map(bitsOf);
  const extra = (b: Bit) => hints && !!b.line && wordsOf(b.line).every((w) => w.extra);
  const found = pages.map((p, n) => {
    const near = [n - 1, n + 1, n - 2, n + 2].filter((k) => all[k] && Math.abs(pages[k].page.h - p.page.h) < 2 && Math.abs(pages[k].page.w - p.page.w) < 2);
    const again = (b: Bit) => near.some((k) => all[k].some((o) => alike(b, o, k - n)));
    const s = all[n].toSorted((a, b) => a.top - b.top);
    const top: Bit[] = [];
    for (const b of s) {
      if (b.top > p.page.h * 0.3 || b.bottom > p.page.h * 0.4 || !(again(b) || extra(b))) break;
      top.push(b);
    }
    const bottom: Bit[] = [];
    for (const b of all[n].toSorted((a, b) => b.bottom - a.bottom)) {
      if (b.bottom < p.page.h * 0.75 || top.includes(b) || !(again(b) || extra(b))) break;
      bottom.push(b);
    }
    return { top, bottom: bottom.reverse(), whole: top.length + bottom.length === s.length };
  });
  // A page with an edge of its own, such as the first one: a line that stands where the other pages have theirs.
  const mids = (side: "top" | "bottom") => found.flatMap((f) => f[side].filter((b) => b.line).map((b) => b.y)).toSorted((a, b) => a - b);
  for (const side of ["top", "bottom"] as const) {
    const ys = mids(side);
    if (!ys.length) continue;
    const y = ys[ys.length >> 1];
    found.forEach((f, n) => {
      if (f[side].length || pages.length < 2) return;
      const s = all[n].toSorted((a, b) => (side === "top" ? a.top - b.top : b.bottom - a.bottom));
      let k = 0;
      while (k < s.length && k < 4 && s[k].line && (side === "top" ? s[k].y < y + 8 : s[k].y > y - 8)) k++;
      const next = s[k];
      if (!k || !next || (side === "top" ? next.top - s[k - 1].bottom : s[k - 1].top - next.bottom) < 9) return;
      f[side].push(...s.slice(0, k).toSorted((a, b) => a.top - b.top));
      f.whole = false;
    });
  }
  // Pages that hold nothing else are not made of headers.
  return found.filter((f) => f.whole).length > found.length / 2 ? found.map(() => ({ top: [], bottom: [] })) : found;
}

function without(p: PageParts, bits: Bit[]): PageParts {
  const words = new Set(bits.flatMap((b) => (b.line ? wordsOf(b.line) : [])));
  const items = new Set(bits.map((b) => b.item));
  return { ...p, frags: p.frags.filter((f) => !f.words.some((w) => words.has(w))), tables: p.tables.filter((t) => !items.has(t)), pictures: p.pictures.filter((t) => !items.has(t)), rules: p.rules.filter((t) => !items.has(t)) };
}

// ---------------------------------------------------------------- columns into blocks

function tableOf(t: TableItem, x0: number, env: Env): FTable {
  const g = t.grid;
  const R = g.ys.length - 1;
  const lines = g.cells.map((c) => linesOf(fragsOf(c.words)));
  // The room at the left inside the cells is the same all over the table.
  const lefts = g.cells.flatMap((c, i) => lines[i].map((l) => l.x - g.xs[c.col])).filter((d) => d >= 0);
  const pad = Math.min(8, Math.max(1.5, num(lefts)[Math.floor(lefts.length * 0.1)] ?? 5.4));
  const rows: FTable["rows"] = Array.from({ length: R }, (_, r) => ({ h: g.ys[r + 1] - g.ys[r], cells: [] }));
  g.cells.forEach((c, i) => {
    const [w, h] = [g.xs[c.col + c.cols] - g.xs[c.col], g.ys[c.row + c.rows] - g.ys[c.row]];
    const x = c.turn ? 0 : g.xs[c.col];
    const x2 = x + (c.turn ? h : w);
    const y = c.turn ? 0 : g.ys[c.row];
    const y2 = y + (c.turn ? w : h);
    const inner = lines[i];
    const blocks: FBlock[] = parasOf(inner, x + pad, x2 - Math.min(pad, 5.4), env);
    space(blocks, y, env);
    const cell: FCell & { col: number } = { col: c.col, cols: c.cols, rows: c.rows, blocks, back: c.back, top: c.top, bottom: c.bottom, left: c.left, right: c.right, ...(c.turn && { turn: c.turn }) };
    if (inner.length) {
      const up = inner[0].top - y;
      const down = y2 - inner.at(-1)!.bottom;
      const p = blocks[0] as FPara;
      if (up > 5 && Math.abs(up - down) < Math.max(3.5, up * 0.3)) {
        cell.valign = "center";
        p.before = 0;
      } else if (up > 8 && down < 4) {
        cell.valign = "bottom";
        p.before = 0;
      } else if (p.before < 1.5) p.before = 0;
    }
    rows[c.row].cells.push(cell);
  });
  for (const r of rows) r.cells.sort((a, b) => a.col - b.col);
  return { t: "table", xs: g.xs, rows, left: g.xs[0] - x0, pad, top: t.top, bottom: t.bottom, ruled: g.how === "ruled" };
}

/** Works out the room between blocks. `y` is where the first one may start. */
function space(blocks: FBlock[], y: number, env: Env) {
  let at = y;
  let prev: FPara | null = null;
  for (const b of blocks) {
    if (b.t === "table") {
      if (prev) prev.after = Math.max(0, b.top - at);
      at = b.bottom;
      prev = null;
      continue;
    }
    const first = b.lines[0];
    const pic = b.items.find((i) => i.t === "picture" && !i.at);
    const parts = b.line > 0 ? lineParts(env.fonts, b.look, b.line) : { h: -b.line / b.size, base: (-b.line / b.size) * 0.8, below: (-b.line / b.size) * 0.2, natural: 1 };
    const pics = b.items.flatMap((i) => (i.t === "picture" && !i.at ? [i.pic] : []));
    let top = pic?.t === "picture" ? Math.min(...pics.map((q) => q.top)) : first ? first.y - parts.base * b.size : at;
    if (first && b.rule?.top && b.ruleGap?.top !== undefined) top = Math.min(top, first.top - b.ruleGap.top);
    // A single line that would touch the one above it is set tighter.
    if (first && b.lines.length === 1 && b.line > 1 && prev?.lines.length && top < at - 0.5) {
      b.line = Math.max(1, b.line - (at - top) / b.size / parts.natural);
      if (b.line < 1.03) b.line = 1;
    }
    const gap = Math.max(0, top - at);
    if (prev) prev.after = gap;
    else b.before = gap;
    at = pic?.t === "picture" ? Math.max(...pics.map((q) => q.bottom)) : first ? b.lines.at(-1)!.y + parts.below * b.size : at;
    if (first && b.rule?.bottom && b.ruleGap?.bottom !== undefined) at = Math.max(at, b.lines.at(-1)!.bottom + b.ruleGap.bottom);
    prev = b;
  }
  for (const b of blocks) if (b.t === "p") for (const k of ["before", "after"] as const) b[k] = Math.round(b[k] * 10) / 10;
}

function blocksOf(col: Column, x0: number, x1: number, env: Env, tight = false): FBlock[] {
  const out: FBlock[] = [];
  let lines: Line[] = [];
  let pending: { w: number; color: string; y: number } | null = null;
  const flush = () => {
    const more = lines.length ? parasOf(lines, x0, x1, env) : [];
    if (pending && more.length) {
      more[0].rule = { top: { w: pending.w, color: pending.color } };
      more[0].ruleGap = { top: Math.max(0, more[0].lines[0].top - pending.y) };
      pending = null;
    }
    out.push(...more);
    lines = [];
  };
  const float: PictureItem[] = [];
  for (const it of col.items) {
    if (it.t === "line") lines.push(it);
    else if (it.t === "table") {
      flush();
      out.push(tableOf(it, x0, env));
    } else if (it.t === "picture") {
      const beside = col.items.some((l) => l.t === "line" && l.y - l.size * 0.3 > it.top && l.y - l.size * 0.3 < it.bottom && (l.x > it.x2 - 3 || l.x2 < it.x + 3));
      if (beside && !tight) float.push(it);
      else {
        flush();
        // Pictures beside each other share a line.
        const last = out.at(-1);
        const row = last?.t === "p" && !last.lines.length ? last.items.flatMap((i) => (i.t === "picture" && !i.at ? [i.pic] : [])) : [];
        if (row.length && row.every((q) => (q.x2 < it.x + 2 || q.x > it.x2 - 2) && Math.min(q.bottom, it.bottom) - Math.max(q.top, it.top) > Math.min(q.bottom - q.top, it.bottom - it.top) * 0.5)) out[out.length - 1] = pictureRow([...row, it], x0, x1, env);
        else out.push(picturePara(it, x0, x1, env));
      }
    } else {
      // A line across the text becomes the border of the paragraph beside it.
      flush();
      const p = out.at(-1);
      const side = { w: it.w, color: it.color };
      const wide = it.x2 - it.x > (x1 - x0) * 0.75;
      if (p?.t === "p" && wide && p.lines.length && it.top - p.lines.at(-1)!.bottom < p.size * 1.2) {
        p.rule = { ...p.rule, bottom: side };
        p.ruleGap = { ...p.ruleGap, bottom: Math.max(0, it.top - p.lines.at(-1)!.bottom) };
      }
      else if (wide || it.x2 - it.x > 60) pending = { ...side, y: it.bottom };
    }
  }
  flush();
  // Pictures with text beside them stand on the page, held by the paragraph nearest to their top.
  for (const f of float) {
    const paras = out.filter((b): b is FPara => b.t === "p" && b.lines.length > 0);
    const p = paras.find((q) => q.lines.at(-1)!.y > f.top) ?? paras.at(-1);
    if (p) p.items.unshift({ t: "picture", pic: f, w: f.x2 - f.x, h: f.bottom - f.top, at: { x: f.x, y: f.top } });
    else out.push(picturePara(f, x0, x1, env));
  }
  return out;
}

function picturePara(f: PictureItem, x0: number, x1: number, env: Env): FPara {
  const look = env0(env);
  const w = Math.min(f.x2 - f.x, x1 - x0 + 40);
  const mid = Math.abs((f.x + f.x2) / 2 - (x0 + x1) / 2) < 4;
  const right = Math.abs(f.x2 - x1) < 3 && f.x - x0 > 20;
  return { t: "p", items: [{ t: "picture", pic: f, w, h: ((f.bottom - f.top) * w) / (f.x2 - f.x) }], align: mid && f.x - x0 > 3 ? "center" : right ? "right" : "left", left: mid || right ? 0 : f.x - x0, right: 0, first: 0, before: 0, after: 0, line: 1, tabs: [], lines: [], open: false, x0, x1, size: look.size, look, chars: 0 };
}
function pictureRow(list: PictureItem[], x0: number, x1: number, env: Env): FPara {
  const row = list.toSorted((a, b) => a.x - b.x);
  const all = { ...row[0], x2: row.at(-1)!.x2, top: Math.min(...row.map((q) => q.top)), bottom: Math.max(...row.map((q) => q.bottom)) };
  const p = picturePara(all, x0, x1, env);
  const k = Math.min(1, (x1 - x0) / (all.x2 - all.x));
  p.align = "left";
  p.left = k < 1 ? 0 : all.x - x0;
  p.items = [];
  row.forEach((q, i) => {
    if (i && q.x - row[i - 1].x2 > 1) {
      p.tabs.push({ at: (q.x - all.x) * k + p.left, kind: "left" });
      p.items.push({ t: "tab", look: p.look });
    }
    p.items.push({ t: "picture", pic: q, w: (q.x2 - q.x) * k, h: (q.bottom - q.top) * k });
  });
  return p;
}
let bodyLook: Look = { font: { family: "Calibri", bold: false, italic: false, raw: "" }, size: 11, color: "000000" };
const env0 = (_: Env) => bodyLook;

/** Room under the last line of a full page. Word's lines stand a little differently, and a line that doesn't fit moves on. */
const SPARE = 6;

// ---------------------------------------------------------------- the whole document

/** How wide Word sets a line that isn't stretched. */
function widthOf(l: Line, env: Env): number {
  const w = wordsOf(l);
  return w.reduce((s, x, i) => s + env.fonts.known(x.s, { font: x.font.family, bold: x.font.bold, italic: x.font.italic }, x.size) * ((x.font.scale ?? 100) / 100) + (i && spaced(w[i - 1], x) ? spaceOf(l, env) : 0), 0);
}
/** Where text ends at the right: past its longest line, and before the place where one more word would have fitted. */
function rightEdge(cols: Column[], env: Env, fallback: number): number {
  const lines = cols.flatMap((c) => c.items.filter((i): i is Line => i.t === "line"));
  const ends = cols.flatMap((c) => c.items.flatMap((i) => (i.t === "line" && i.x2 - i.x > (c.x2 - c.x) * 0.3 ? [i.x2] : [])));
  if (!ends.length) return fallback;
  const far = Math.max(...lines.map((l) => l.x2));
  const from = Math.min(...lines.map((l) => l.x));
  // Word sets some lines a little wider than they are in the file.
  const own = env.justified ? far : Math.max(...lines.map((l) => (l.x2 > far - 12 && l.frags.length === 1 ? Math.min(l.x2 + 5, l.x + widthOf(l, env)) : 0)));
  const max = Math.max(far, own);
  const near = ends.filter((x) => x > max - 16).length;
  const many = near >= 3 && near >= ends.length * 0.22;
  if (env.justified && many) return max + 0.2;
  let limit = Infinity;
  for (const c of cols) {
    const ls = c.items.filter((i): i is Line => i.t === "line");
    ls.forEach((l, i) => {
      const n = ls[i + 1];
      if (!n || Math.abs(n.size - l.size) > 0.5 || n.y - l.y > l.size * 1.8 || n.y <= l.y) return;
      if (l.x2 - l.x < (max - from) * 0.55) return;
      const more = l.x2 + spaceOf(l, env) + firstWord(n);
      if (more > max + 0.3 && more < limit) limit = more;
    });
  }
  if (fallback > max - 0.5 && fallback < limit - 0.3) return Math.max(max + 0.2, fallback);
  return many || limit < fallback ? Math.min(max + 6, (max + Math.min(limit, max + 12)) / 2) : Math.max(max, fallback);
}

export function flowOf(parts: PageParts[], fonts: Fonts, o: { hints?: boolean } = {}): FDoc {
  const hints = o.hints ?? true;
  const pages = parts.map((p) => p.page);
  const allWords = pages.flatMap((p) => p.words);
  const env: Env = { fonts, pitch: new Map(), inner: new Map(), justified: false, seen: new Set(), hyphens: false };
  fitFonts(allWords, fonts);
  bodyLook = bodyOf(allWords);
  const edges = parts.length > 1 ? findEdges(parts, hints) : [{ top: [], bottom: [] }];
  const bodies = parts.map((p, i) => without(p, [...edges[i].top, ...edges[i].bottom]));
  const bands = bodies.map((p) => bandsOf(p, p.page.w).map((b): Band => ({ cols: b.cols.map((c) => spacedTables(formulas(c, p.page.n), bodyLook.size)) })));
  learn(bands, env, allWords);

  // The text area of pages of one size.
  const areas = new Map<string, { x0: number; x1: number; top: number; bottom: number }>();
  const keyOf = (p: PPage) => `${Math.round(p.w)}x${Math.round(p.h)}`;
  for (const key of new Set(pages.map(keyOf))) {
    const mine = pages.map((_, i) => i).filter((i) => keyOf(pages[i]) === key);
    const p = pages[mine[0]];
    const items = mine.flatMap((i) => bands[i].flatMap((b) => b.cols.flatMap((c, k) => c.items.map((it) => ({ it, first: k === 0, last: k === b.cols.length - 1 })))));
    const xs = num(items.filter((q) => q.first && q.it.t !== "rule" && (q.it.t !== "picture" || q.it.x > 20)).map((q) => (q.it.t === "table" ? q.it.x + 5.4 : q.it.x)));
    // The left margin is where many lines start, unless some stand further out.
    let x0 = xs[0] ?? 72;
    for (const x of xs) if (xs.filter((v) => Math.abs(v - x) < 1.5).length >= Math.max(2, Math.min(xs.length * 0.06, 12))) { x0 = x; break; }
    if (!Number.isFinite(x0) || x0 > p.w * 0.5) x0 = Math.min(72, xs[0] ?? 72);
    const x1 = Math.min(p.w - 8, rightEdge(mine.flatMap((i) => bands[i].map((b) => b.cols.at(-1)!)), env, Math.max(p.w - x0, ...items.filter((q) => q.last && q.it.t === "table").map((q) => q.it.x2 - 5.4))));
    const tops = mine.flatMap((i) => { const a = bands[i].flatMap((b) => b.cols.flatMap((c) => c.items)); return a.length ? [Math.min(...a.map((q) => (q.t === "line" ? q.y - 0.95 * q.size : q.top)))] : []; });
    const ends = mine.flatMap((i) => { const a = bands[i].flatMap((b) => b.cols.flatMap((c) => c.items)); return a.length ? [Math.max(...a.map((q) => (q.t === "line" ? q.y + 0.25 * q.size : q.bottom)))] : []; });
    areas.set(key, { x0, x1, top: Math.max(0, Math.min(...tops, p.h * 0.4)), bottom: Math.min(p.h, Math.max(...ends, p.h * 0.6) + SPARE) });
  }

  const { notes, floor, ...noting } = notesOf(bands, pages, env);

  const numbering = pageNumbers(edges);

  // Page by page into sections.
  const starts: (FPara | undefined)[] = [];
  const sections: (FSection & { key: string; x0: number; x1: number; from: number; xs: number[]; run: PageRun | null })[] = [];
  let lastPara: { p: FPara; page: number; last: Line } | null = null;
  bands.forEach((list, n) => {
    const p = pages[n];
    const area = areas.get(keyOf(p))!;
    let fresh = true;
    for (const b of list) {
      if (!b.cols.some((c) => c.items.length)) continue;
      const many = b.cols.length > 1;
      const w = many ? Math.max(...b.cols.map((c) => c.x2 - c.x)) : 0;
      const even = many && b.cols.every((c) => c.x2 - c.x > w * 0.72 || rightOpen(c));
      const xs = b.cols.map((c) => c.x);
      const ends = b.cols.map((c, k) => (many ? Math.min(k < b.cols.length - 1 ? b.cols[k + 1].x - 6 : Math.max(area.x1, c.x2), even ? c.x + w : rightEdge([c], env, c.x2)) : area.x1));
      const x0 = many ? Math.min(xs[0], area.x0 + (Math.abs(xs[0] - area.x0) < 4 ? 0 : 1e9)) : area.x0;
      const key = `${keyOf(p)}|${xs.length}|${many ? xs.map((x) => Math.round(x / 8)).join() : ""}`;
      let s = sections.at(-1);
      const near = s && s.key.split("|")[0] === keyOf(p) && s.xs.length === xs.length && (!many || s.xs.every((x, k) => Math.abs(x - xs[k]) < 6));
      if (!s || !near || s.run !== numbering[n]) {
        s = { key, from: n, w: p.w, h: p.h, margin: [area.top, p.w - Math.max(area.x1, ends.at(-1)!), p.h - area.bottom, Math.min(x0, area.x0)], headerAt: 36, footerAt: 36, cols: many ? ends.map((e, k) => ({ w: Math.max(20, e - (k ? xs[k] : Math.min(x0, area.x0))), gap: k < ends.length - 1 ? xs[k + 1] - e : 0 })) : [], start: fresh ? "nextPage" : "continuous", header: {}, footer: {}, titlePage: false, blocks: [], x0, x1: ends.at(-1)!, xs: many ? xs : [0], run: numbering[n] };
        sections.push(s);
      }
      b.cols.forEach((c, k) => {
        const cx = many ? (k ? xs[k] : Math.min(x0, area.x0)) : area.x0;
        const blocks = blocksOf(c, cx, ends[k], env);
        if (!blocks.length) return;
        const place = fresh ? "page" : k ? "column" : "band";
        space(blocks, place === "band" ? bottomOf(s!.blocks.at(-1) ?? sections.at(-2)?.blocks.at(-1)) ?? area.top : place === "page" ? area.top : Math.min(...b.cols.flatMap((q) => q.items.map((i) => i.top))), env);
        const f = blocks[0];
        // A paragraph that runs on from the page or column before. A figure may stand between its halves.
        const on = place !== "band" && lastPara ? goesOn(lastPara.p, lastPara.last, blocks, env) : -1;
        if (on >= 0 && lastPara && blocks[on].t === "p") {
          const f = blocks[on] as FPara;
          merge(lastPara.p, f, env);
          blocks.splice(on, 1);
          if (f.lines.length === 1 || lastPara.p.lines.length === f.lines.length + 1) lastPara.p.noWidow = true;
        } else if (place === "page" && n > 0 && s!.from !== n) {
          const prev = bands[n - 1].flatMap((q) => q.cols.at(-1)!.items);
          const end = prev.length ? Math.max(...prev.map((i) => i.bottom)) : 0;
          const need = f.t === "p" ? (f.lines.length ? Math.min(3, f.lines.length + (f.lines.length < 3 ? 1 : 0)) * f.size * 1.3 : 30) : (f.rows[0]?.h ?? 20);
          if (Math.min(area.bottom, floor[n - 1] ?? 1e9) - end > need + 3) { f.newPage = true; f.onPage = n; }
          else if (f.t === "p") lastGap(s!.blocks, f);
        } else if (place === "column" && f.t === "p") {
          // Text that fills the column flows on by itself.
          const prev = b.cols[k - 1].items;
          const end = prev.length ? Math.max(...prev.map((i) => i.bottom)) : 0;
          const low = Math.max(...b.cols.flatMap((q) => q.items.map((i) => i.bottom)), b === list.at(-1) ? Math.min(area.bottom, floor[n] ?? 1e9) : 0);
          const need = f.lines.length ? Math.min(3, f.lines.length + (f.lines.length < 3 ? 1 : 0)) * f.size * 1.3 : Math.min(200, bottomOf(f)! - (f.items.find((i) => i.t === "picture") as { pic: PictureItem }).pic.top);
          if (!even || low - end > need + 3) f.newColumn = true;
          else lastGap(s!.blocks, f);
        }
        starts[n] ??= firstPara(blocks);
        s!.blocks.push(...blocks);
        const e = s!.blocks.at(-1);
        lastPara = e?.t === "p" && e.lines.length ? { p: e, page: n, last: e.lines.at(-1)! } : null;
        fresh = false;
      });
    }
    // A page that is all picture, like a scan. It hangs on an empty line.
    if (fresh && parts[n].behind.length) {
      let s = sections.at(-1);
      if (!s || s.key.split("|")[0] !== keyOf(p) || s.xs.length > 1 || s.run !== numbering[n]) {
        s = { key: `${keyOf(p)}|1|`, from: n, w: p.w, h: p.h, margin: [area.top, p.w - area.x1, p.h - area.bottom, area.x0], headerAt: 36, footerAt: 36, cols: [], start: "nextPage", header: {}, footer: {}, titlePage: false, blocks: [], x0: area.x0, x1: area.x1, xs: [0], run: numbering[n] };
        sections.push(s);
      }
      const f = emptyPara();
      if (s.from !== n) { f.newPage = true; f.onPage = n; }
      starts[n] = f;
      s.blocks.push(f);
      lastPara = null;
    }
  });
  if (!sections.length) sections.push({ key: "", from: 0, w: pages[0]?.w ?? 595, h: pages[0]?.h ?? 842, margin: [72, 72, 72, 72], headerAt: 36, footerAt: 36, cols: [], start: "nextPage", header: {}, footer: {}, titlePage: false, blocks: [], x0: 72, x1: 523, xs: [0], run: null });

  // What lies behind the text: held by the header when every page has it.
  const back = parts.map((q) => q.behind[0] as PictureItem | undefined);
  const mark = (q?: PictureItem) => (q ? [q.x, q.top, q.x2, q.bottom].map(Math.round).join() + (q.only?.size ?? 0) : "");
  // PDF.js gives a photo one name, with g_ in front, from the second page that shows it. Scans have another photo on every page.
  const sameAs = (q: PictureItem, o: PictureItem) => mark(q) === mark(o) && (q.photos ?? []).every((id, i) => typeof id === "string" && id.startsWith("g_") && id === o.photos?.[i]);
  const common = back.length > 2 && back.slice(1).every((q) => q && sameAs(q, back[1]!)) ? back[1]! : null;
  const held = (q: PictureItem): FItem => ({ t: "picture", pic: q, w: q.x2 - q.x, h: q.bottom - q.top, at: { x: q.x, y: q.top, behind: true } });
  back.forEach((q, i) => {
    if (q && !(common && (i > 0 || mark(q) === mark(common)))) starts[i]?.items.unshift(held(q));
  });

  const evenOdd = headersOf(sections, parts, edges, env, numbering);
  if (common)
    for (const s of sections) {
      const box = (s.header.default ??= []);
      let p = firstPara(box);
      if (!p) box.unshift((p = emptyPara()));
      p.items.unshift(held(common));
      if (s.titlePage && back[0] && mark(back[0]) === mark(common)) {
        const one = (s.header.first ??= []);
        let q = firstPara(one);
        if (!q) one.unshift((q = emptyPara()));
        q.items.unshift(held(common));
      }
    }
  const all = sections.flatMap((s) => s.blocks);
  const lists = listsOf(all);
  headingsOf(all, bodyLook);
  joinTables(sections);
  const paras = all.filter((b): b is FPara => b.t === "p" && !b.heading && !b.title && b.lines.length > 0);
  const weigh = (f: (p: FPara) => number) => { const m = new Map<number, number>(); for (const p of paras) if (p.lines.length > 1 || paras.length < 8) m.set(Math.round(f(p) * 50) / 50, (m.get(Math.round(f(p) * 50) / 50) ?? 0) + p.lines.length); return [...m].toSorted((a, b) => b[1] - a[1])[0]?.[0]; };
  return { sections, ...lists, body: { look: bodyLook, line: weigh((p) => p.line) ?? 1, after: 0 }, notes, ...noting, hyphens: env.hyphens, evenOdd };
}
/** The room under the last paragraph of a page can't be seen there. It's taken from the ones like it. */
function lastGap(blocks: FBlock[], next: FPara) {
  const p = blocks.at(-1);
  if (p?.t !== "p" || p.after > 1) return;
  const like = blocks.slice(-12, -1).findLast((q): q is FPara => q.t === "p" && q.lines.length > 0 && Math.abs(q.size - p.size) < 0.6 && !!q.label === !!p.label && Math.abs(q.left - p.left) < 2);
  if (like) p.after = Math.max(0, like.after - next.before);
}
/** The block that carries on the paragraph before the break: the first one, or the one behind a figure and its words. */
function goesOn(a: FPara, last: Line, blocks: FBlock[], env: Env): number {
  for (let k = 0; k < Math.min(blocks.length, 6); k++) {
    const b = blocks[k];
    if (b.t === "p" && b.lines.length && runsOn(a, last, b, env) && (k === 0 || /^\p{Ll}/u.test(textOfLine(b.lines[0])))) return k;
    const figure = b.t === "table" || !b.lines.length || /^(fig|table|tab|gambar|rajah|jadual|chart|plate|source|note)/i.test(textOfLine(b.lines[0])) || b.size < a.size - 0.6;
    if (!figure) return -1;
  }
  return -1;
}
/** Word's font can be wider or narrower than the one in the file. Its letters are then set to fit. */
function fitFonts(words: PWord[], fonts: Fonts) {
  const by = new Map<PWord["font"], { real: number; ours: number; n: number }>();
  for (const w of words) {
    if (w.font.symbol || w.font.own || w.s.length < 2 || w.vert || !known(w.font.family)) continue;
    const e = by.get(w.font) ?? { real: 0, ours: 0, n: 0 };
    by.set(w.font, e);
    e.real += w.w;
    e.ours += fonts.known(w.s, { font: w.font.family, bold: w.font.bold, italic: w.font.italic }, w.size);
    e.n += w.s.length;
  }
  for (const [f, e] of by) {
    const k = e.ours ? e.real / e.ours : 1;
    if (e.n > 40 && Math.abs(k - 1) > 0.03) f.scale = Math.round(Math.min(1.3, Math.max(0.7, k)) * 100);
    else delete f.scale;
  }
}
const firstPara = (list: FBlock[]): FPara | undefined => list.find((b): b is FPara => b.t === "p");
const emptyPara = (): FPara => ({ t: "p", items: [], align: "left", left: 0, right: 0, first: 0, before: 0, after: 0, line: 1, tabs: [], lines: [], open: false, x0: 0, x1: 0, size: 1, look: { ...bodyLook, size: 1 }, chars: 0 });
const rightOpen = (c: Column) => c.items.every((i) => i.t === "line");
const bottomOf = (b?: FBlock) => (!b ? undefined : b.t === "table" ? b.bottom : b.lines.at(-1)?.bottom ?? (b.items.find((i) => i.t === "picture") as { pic: PictureItem } | undefined)?.pic.bottom);

function bodyOf(words: PWord[]): Look {
  const by = new Map<string, { n: number; w: PWord }>();
  for (const w of words) {
    if (w.vert || w.font.symbol) continue;
    const k = `${w.font.family}|${Math.round(w.size * 2)}|${w.font.bold}|${w.font.italic}|${w.color}`;
    const e = by.get(k);
    if (e) e.n += w.s.length;
    else by.set(k, { n: w.s.length, w });
  }
  const w = [...by.values()].toSorted((a, b) => b.n - a.n)[0]?.w;
  return w ? { font: { ...w.font, bold: false, italic: false }, size: Math.round(w.size * 2) / 2, color: w.color } : { font: { family: "Calibri", bold: false, italic: false, raw: "" }, size: 11, color: "000000" };
}

/** The usual distance between lines, whether text is set flush, and how words are cut. */
function learn(bands: Band[][], env: Env, words: PWord[]) {
  const at = new Map<string, Map<number, number>>();
  const inner = new Map<string, Map<number, number>>();
  let flush = 0;
  let ragged = 0;
  let cut = 0;
  for (const b of bands.flat())
    for (const c of b.cols) {
      const ls = c.items.filter((i): i is Line => i.t === "line");
      const x1 = Math.max(c.x, ...ls.map((l) => l.x2));
      ls.forEach((l, i) => {
        const next = ls[i + 1];
        if (!next) return;
        const w = wordsOf(l)[0];
        const v = wordsOf(next)[0];
        const dy = (next.y - l.y) / w.size;
        if (pitchKey(w) === pitchKey(v) && dy > 0.7 && dy < 3) {
          const m = at.get(pitchKey(w)) ?? new Map<number, number>();
          at.set(pitchKey(w), m);
          const k = Math.round(dy * 50);
          // Lines that run on count more: a paragraph's own distance, not that between paragraphs.
          const on = !hadRoomRough(l, next, x1) && Math.abs(l.x - next.x) < 1.5 && l.x2 - l.x > 130 && l.frags.length === 1 && l.frags[0].words.length > 4;
          m.set(k, (m.get(k) ?? 0) + (on ? 3 : 0.3));
          if (on) {
            const n = inner.get(pitchKey(w)) ?? new Map<number, number>();
            inner.set(pitchKey(w), n);
            n.set(k, (n.get(k) ?? 0) + 1);
          }
        }
        if (l.x2 - l.x > (x1 - c.x) * 0.85 && l.frags.length === 1) Math.abs(l.x2 - x1) < 1.2 ? flush++ : ragged++;
        if (/\p{Ll}[-\u2010]$/u.test(wordsOf(l).at(-1)!.s) && /^\p{Ll}/u.test(v.s)) cut++;
      });
    }
  for (const [k, m] of at) env.pitch.set(k, [...m].toSorted((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] / 50);
  for (const [k, m] of inner) env.inner.set(k, [...m].toSorted((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] / 50);
  env.justified = flush > ragged && flush > 4;
  env.hyphens = cut >= 4;
  for (const w of words) for (const s of w.s.toLowerCase().split(/[^\p{L}\p{N}-]+/u)) if (s && !s.endsWith("-")) env.seen.add(s);
}
const hadRoomRough = (l: Line, next: Line, x1: number) => x1 - l.x2 > wordsOf(next)[0].w + l.size * 0.25;

/** Whether a paragraph goes on after a page or column break. */
function runsOn(a: FPara, last: Line, b: FPara, env: Env): boolean {
  if (b.label && !b.label.weak) return false;
  if (Math.abs(a.size - b.size) > 0.6 || a.look.font.family !== b.look.font.family || !b.lines.length) return false;
  if (a.align === "center" || b.align === "center") return false;
  const x = b.lines[0];
  const shift = { ...x, x: x.x - b.x0 + a.x0, x2: x.x2 - b.x0 + a.x0 };
  if (hadRoom(last, shift as Line, a.x0, a.x1 - (a.right > 4 ? a.right : 0), env)) return false;
  const text = textOfLine(last);
  const next = textOfLine(x);
  const inset = Math.abs(shift.x - (a.lines.length > 1 ? a.lines.at(-1)!.x : a.label?.textX ?? a.lines[0].x));
  if (b.first > 3 || inset > 14) return false;
  if (/^[\p{Ll}(,;)]/u.test(next)) return true;
  if (/[.!?:]["”’)]?$/.test(text)) return inset < 1.5 && !b.first && a.lines.length > 1 && a.align === "justify" && b.lines.length > 1 && a.first > 3;
  return true;
}

function merge(a: FPara, b: FPara, env: Env) {
  a.right = Math.max(0, a.right);
  // The last line's end: a space, or two halves of a word.
  const items: FItem[] = a.items;
  const p = items.at(-1);
  if (p?.t === "text") {
    const w = wordsOf(a.lines.at(-1)!).at(-1)!.s;
    const n = wordsOf(b.lines[0])[0].s;
    if (/\p{L}-$/u.test(w) && /^\p{Ll}/u.test(n)) {
      const x = (/[\p{L}\p{N}]+-$/u.exec(p.text)?.[0] ?? "").slice(0, -1).toLowerCase();
      const y = (/^[\p{L}\p{N}]+/u.exec(n)?.[0] ?? "").toLowerCase();
      if (!env.seen.has(`${x}-${y}`) && (env.seen.has(x + y) || env.hyphens)) p.text = p.text.slice(0, -1);
    } else if (!/[-–—/ ]$/.test(p.text)) p.text += " ";
  }
  for (const i of b.items) {
    const q = items.at(-1);
    if (q?.t === "text" && i.t === "text" && JSON.stringify(q.look) === JSON.stringify(i.look)) q.text += i.text;
    else items.push(i);
  }
  a.lines = [...a.lines, ...b.lines];
  a.after = b.after;
  a.chars += b.chars;
  if (a.align === "left" && b.align === "justify") a.align = "justify";
  if (a.lines.length - b.lines.length === 1 && b.lines.length > 1 && !a.label) {
    // One line before the break: the lines after it show where the text stands.
    a.first = a.left + a.first - b.left;
    a.left = b.left;
  }
}

/** A table cut by a page break is one table. */
function joinTables(sections: FSection[]) {
  for (const s of sections) {
    for (let i = 1; i < s.blocks.length; i++) {
      const a = s.blocks[i - 1];
      const b = s.blocks[i];
      if (a.t !== "table" || b.t !== "table" || b.newPage || b.top > a.bottom - 1 || a.xs.length !== b.xs.length || !a.xs.every((x, k) => Math.abs(x - b.xs[k]) < 3)) continue;
      const text = (r: FTable["rows"][number]) => r.cells.map((c) => c.blocks.map((p) => (p.t === "p" ? p.items.map((q) => (q.t === "text" ? q.text : "")).join("") : "")).join("/")).join("|");
      let n = 0;
      while (n < 3 && n < b.rows.length - 1 && n < a.rows.length && text(a.rows[n]) === text(b.rows[n]) && text(b.rows[n]).length > 3) n++;
      for (let k = 0; k < n; k++) a.rows[k].header = true;
      a.rows.push(...b.rows.slice(n));
      a.bottom = b.bottom;
      s.blocks.splice(i--, 1);
    }
  }
}

// ---------------------------------------------------------------- footnotes

const MARK = /^(\d{1,3}|[*∗†‡§¶]{1,3})$/;
interface Found { page: number; mark: string; paras: FPara[]; refs: PWord }

/** Small text at the foot of a page or column that belongs to a mark in the text. */
function notesOf(bands: Band[][], pages: PPage[], env: Env) {
  const list: Found[] = [];
  const floor: (number | undefined)[] = [];
  bands.forEach((all, n) => {
    const band = all.findLast((b) => b.cols.some((c) => c.items.length));
    if (!band) return;
    const own = new Set<PWord>();
    const made: { col: Column; from: number; notes: { mark: string; lines: Line[] }[] }[] = [];
    for (const col of band.cols) {
      const items = col.items;
      const width = Math.max(col.x2 - col.x, 80);
      // A short line across marks where they start; without one it's the smaller letters.
      let from = items.findLastIndex((i) => i.t === "rule" && i.x2 - i.x < width * 0.62 && i.x - col.x < 12 && i.top > pages[n].h * 0.3) + 1;
      if (!from || items.slice(from).some((i) => i.t !== "line") || !items[from]) {
        from = items.length;
        while (from > 0 && items[from - 1].t === "line" && (items[from - 1] as Line).size < bodyLook.size - 0.7) from--;
      }
      const lines = items.slice(from) as Line[];
      const markOf = (l: Line) => { const w = wordsOf(l); return w.length > 1 && MARK.test(w[0].s) && (w[0].vert === "super" || lines.length < 40) ? w[0] : null; };
      if (!lines.length || !markOf(lines[0]) || (from === 0 && band.cols.length === 1 && all.length === 1)) continue;
      const notes: { mark: string; lines: Line[] }[] = [];
      for (const l of lines) {
        const m = markOf(l);
        const last = notes.at(-1);
        const next = !!m && (!last || (/\d/.test(m.s) ? !/\d/.test(last.mark) || Number(m.s) === Number(last.mark) + 1 : m.vert === "super"));
        if (m && next) {
          own.add(m);
          notes.push({ mark: m.s, lines: [lineOf(fragsOf(wordsOf(l).slice(1)))] });
        } else last!.lines.push(l);
      }
      for (const l of lines) for (const w of wordsOf(l)) own.add(w);
      made.push({ col, from, notes });
    }
    for (const { col, from, notes } of made) {
      const refs = notes.map((q) => pages[n].words.find((w) => w.vert === "super" && w.s === q.mark && !own.has(w) && !w.note));
      if (!refs.every(Boolean) || new Set(refs).size < refs.length) continue;
      const x1 = Math.max(col.x2, ...notes.flatMap((q) => q.lines.map((l) => l.x2)));
      notes.forEach((q, k) => {
        const lines = q.lines;
        const paras = parasOf(lines, Math.min(col.x, ...lines.map((l) => l.x)), x1, env);
        for (const p of paras) {
          p.before = p.after = 0;
          if (p.label) unlabel(p);
          if (p.left + p.first < 24) p.left = p.first = 0;
        }
        list.push({ page: n, mark: q.mark, paras, refs: refs[k]! });
        refs[k]!.note = list.length;
      });
      floor[n] = Math.min(floor[n] ?? 1e9, col.items[from].top);
      const rule = col.items[from - 1];
      col.items.splice(rule?.t === "rule" ? from - 1 : from);
    }
  });
  // Numbers that run on through the file, or start again on each page, can be left to Word.
  const nums = list.filter((q) => /\d/.test(q.mark));
  const start = Number(nums[0]?.mark ?? 1);
  const through = nums.every((q, i) => Number(q.mark) === start + i);
  const each = !through && nums.every((q, i) => Number(q.mark) === (nums[i - 1]?.page === q.page ? Number(nums[i - 1].mark) + 1 : 1));
  const notes = new Map<number, FNote>();
  list.forEach((q, i) => notes.set(i + 1, { paras: q.paras, ...((!/\d/.test(q.mark) || !(through || each)) && { mark: q.mark }) }));
  return { notes, floor, noteStart: through ? start : 1, noteEachPage: each };
}

// ---------------------------------------------------------------- headers, footers and page numbers

function headersOf(sections: (FSection & { from: number; x0: number; x1: number; run: PageRun | null })[], parts: PageParts[], edges: { top: Bit[]; bottom: Bit[] }[], env: Env, numbering: (PageRun | null)[]): boolean {
  const build = (n: number, side: "top" | "bottom"): FBlock[] | undefined => {
    const bits = edges[n][side];
    if (!bits.length) return undefined;
    const s = sections.findLast((q) => q.from <= n) ?? sections[0];
    const x0 = s.margin[3];
    const x1 = s.w - s.margin[1];
    const items: Item[] = bits.flatMap((b): Item[] => (b.line ? [b.line] : b.item ? [b.item] : []));
    const blocks = blocksOf({ x: x0, x2: x1, items: items.toSorted((a, b) => a.top - b.top) }, x0, x1, env);
    space(blocks, Math.min(...bits.map((b) => b.top)), env);
    fields(blocks, n, parts.length, numbering[n]);
    return blocks;
  };
  const sig = (n: number, side: "top" | "bottom") => edges[n]?.[side].map((b) => b.text).join("\n") ?? "";
  let evenOdd = false;
  const N = parts.length;
  sections.forEach((s, i) => {
    const to = (sections.slice(i + 1).find((q) => q.from > s.from)?.from ?? N) - 1;
    const range = Array.from({ length: Math.max(1, to - s.from + 1) }, (_, k) => s.from + k);
    for (const side of ["top", "bottom"] as const) {
      const box = side === "top" ? s.header : s.footer;
      const rest = range.length > 1 ? range.slice(1) : range;
      const count = new Map<string, number[]>();
      for (const n of rest) count.set(sig(n, side), [...(count.get(sig(n, side)) ?? []), n]);
      const top = [...count].toSorted((a, b) => b[1].length - a[1].length);
      const usual = top[0];
      if (!usual) continue;
      box.default = build(usual[1][0], side);
      const odd = top.slice(0, 2);
      if (odd.length === 2 && odd.every((q) => q[1].length >= 2 && q[1].every((n) => n % 2 === q[1][0] % 2)) && odd[0][1][0] % 2 !== odd[1][1][0] % 2) {
        evenOdd = true;
        const even = odd.find((q) => q[1][0] % 2 === 1)!;
        box.default = build(odd.find((q) => q !== even)![1][0], side);
        box.even = build(even[1][0], side);
      }
      if (range.length > 1 && sig(range[0], side) !== usual[0] && !(evenOdd && sig(range[0], side) === sig(range[2] ?? -1, side))) {
        s.titlePage = true;
        box.first = build(range[0], side);
      }
      const bits = rest.flatMap((n) => edges[n][side]);
      if (bits.length) {
        if (side === "top") s.headerAt = Math.max(0, Math.min(...bits.map((b) => (b.line ? b.line.y - 0.93 * b.line.size : b.top))));
        else s.footerAt = Math.max(0, s.h - Math.max(...bits.map((b) => (b.line ? b.line.y + 0.24 * b.line.size : b.bottom))));
      }
    }
    // A first page of its own needs both of its edges, even when one is like the others.
    if (s.titlePage) {
      s.header.first ??= build(range[0], "top");
      s.footer.first ??= build(range[0], "bottom");
    }
    const run = s.run;
    if (run?.roman) s.numberFormat = run.roman;
    if (run && (i === 0 ? run.off : sections[i - 1].run !== run)) s.startNumber = s.from + 1 + run.off;
  });
  return evenOdd;
}

/** Pages whose numbers count on: the printed number less the page's place. */
interface PageRun {
  off: number;
  roman?: "lowerRoman" | "upperRoman";
}
function pageNumbers(edges: { top: Bit[]; bottom: Bit[] }[]): (PageRun | null)[] {
  const cands = edges.map((e, n) => {
    const seen = new Set<string>();
    for (const b of [...e.top, ...e.bottom])
      for (const w of b.line ? wordsOf(b.line) : b.item?.t === "table" ? b.item.grid.cells.flatMap((c) => c.words) : []) {
        for (const m of w.s.matchAll(/\d{1,4}/g)) seen.add(`|${Number(m[0]) - n - 1}`);
        const r = romanValue(w.s);
        if (r) seen.add(`${w.s === w.s.toLowerCase() ? "lowerRoman" : "upperRoman"}|${r - n - 1}`);
      }
    return seen;
  });
  const N = edges.length;
  const out: (PageRun | null)[] = Array(N).fill(null);
  let last: PageRun | null = null;
  let done = 0;
  for (let n = 0; n < N; ) {
    // The way of counting that lasts longest from here. Pages without any number may lie between.
    let best = { key: "", hits: 0, end: n };
    for (const key of cands[n]) {
      let hits = 0;
      let end = n;
      let miss = 0;
      for (let k = n; k < N && miss < 3; k++) {
        if (cands[k].has(key)) (hits++, (end = k + 1), (miss = 0));
        else if (!cands[k].size) miss++;
        else break;
      }
      const off = (s: string) => Math.abs(Number(s.split("|")[1]));
      if (hits > best.hits || (hits === best.hits && off(key) < off(best.key || "|999"))) best = { key, hits, end };
    }
    if (best.hits < (last ? 3 : 2)) {
      n++;
      continue;
    }
    const [roman, off] = best.key.split("|");
    const run: PageRun = { off: Number(off), ...(roman && { roman: roman as PageRun["roman"] }) };
    // Pages before the first number that shows, such as a cover.
    if (!last && run.off >= 0) done = 0;
    for (let k = last ? n : run.off >= 0 ? 0 : n; k < best.end; k++) out[k] = run;
    last = run;
    n = done = best.end;
  }
  if (last) for (let k = done; k < N; k++) out[k] = last;
  // A page in between without a number of its own goes with the pages before it.
  for (let k = 1; k < N; k++) if (!out[k] && out[k - 1]) out[k] = out[k - 1];
  return out;
}

function fields(blocks: FBlock[], n: number, total: number, numbering: PageRun | null) {
  if (!numbering) return;
  const value = n + 1 + numbering.off;
  const page = numbering.roman === "upperRoman" ? romanOf(value).toUpperCase() : numbering.roman ? romanOf(value) : String(value);
  const walk = (list: FBlock[]) => {
    for (const b of list) {
      if (b.t === "table") {
        for (const r of b.rows) for (const c of r.cells) walk(c.blocks);
        continue;
      }
      if (b.label && !b.label.bullet && b.label.text === page) continue;
      const out: FItem[] = [];
      let done = false;
      for (const i of b.items) {
        if (i.t !== "text") {
          out.push(i);
          continue;
        }
        let text = i.text;
        const cut = (re: RegExp, t: "page" | "pages") => {
          const m = re.exec(text);
          if (!m) return false;
          const a = text.slice(0, m.index + m[1].length);
          if (a) out.push({ ...i, text: a });
          out.push({ t, look: i.look });
          text = text.slice(m.index + m[0].length);
          return true;
        };
        if (!done) done = cut(new RegExp(`(^|[^\\p{L}\\d.,/])${page}(?![\\p{L}\\d]|[.,/]\\d)`, "u"), "page");
        if (done && total > 1) cut(new RegExp(`(^\\s*(?:of|/|from|dari|daripada)?\\s*|\\b(?:of|dari|daripada)\\s+|/\\s*)${total}(?!\\d)`), "pages");
        if (text) out.push({ ...i, text });
      }
      b.items = out;
    }
  };
  walk(blocks);
}

// ---------------------------------------------------------------- lists

function listsOf(all: FBlock[]): Pick<FDoc, "lists" | "nums"> {
  const lists: FDoc["lists"] = [];
  const nums: FDoc["nums"] = [];
  const listed: FPara[] = [];
  const run = (blocks: FBlock[]) => {
    const ps: FPara[] = [];
    for (const b of blocks) {
      if (b.t === "p") ps.push(b);
      else for (const r of b.rows) for (const c of r.cells) run(c.blocks);
    }
    settle(ps);
    let cur: { list: number; num: number; levels: { x: number; def: string }[]; count: number[]; at: number } | null = null;
    ps.forEach((p, i) => {
      const l = p.label;
      if (!l) return;
      const def = l.bullet ? `b${l.text}` : `${l.format}|${l.before}|${l.after}|${l.values.length}`;
      const x = l.x - p.x0;
      const depth = l.values.length - 1;
      let level = -1;
      if (cur && i - cur.at < 40) {
        level = cur.levels.findIndex((q) => q && Math.abs(q.x - x) < 3.5 && q.def === def);
        if (level < 0 && depth > 0) level = cur.levels[depth] ? -1 : cur.levels[depth - 1] ? depth : -1;
        else if (level < 0) {
          const last = cur.levels.length - 1;
          const deep = cur.levels.findLastIndex((q) => q && q.x < x - 3.5);
          if (deep === last && last < 8 && i - cur.at < 3) level = last + 1;
        }
      }
      const value = l.values.at(-1) ?? 1;
      if (level < 0) {
        lists.push({ levels: [] });
        nums.push({ list: lists.length - 1, starts: new Map() });
        cur = { list: lists.length - 1, num: nums.length - 1, levels: [], count: [], at: i };
        level = Math.min(8, depth > 0 ? depth : 0);
      }
      const c = cur!;
      const L = lists[c.list].levels;
      if (!L[level]) {
        const b = l.bullet ? bulletOf(p) : null;
        L[level] = {
          format: l.bullet ? "bullet" : l.format!,
          text: b ? b.sign : `${l.before}${l.values.map((_, k) => `%${depth ? k + 1 : level + 1}`).join(".")}${l.after}`,
          font: b?.font, left: Math.round((p.left + (p.first ? 0 : 0)) * 20) / 20, first: Math.round((l.x - p.x0 - p.left) * 20) / 20, start: l.bullet ? 1 : value, look: l.look,
        };
        c.levels[level] = { x, def };
        c.count[level] = value - 1;
      }
      // A number that isn't the next one starts the count again.
      const parents = l.values.slice(0, -1);
      const off = !l.bullet && ((c.count[level] ?? 0) + 1 !== value || parents.some((v, k) => c.count[k] !== v));
      if (off) {
        nums.push({ list: c.list, starts: new Map(l.values.map((v, k) => [depth ? k : level, v])) });
        c.num = nums.length - 1;
        parents.forEach((v, k) => (c.count[k] = v));
        for (let k = 0; k <= level; k++) L[k] ??= { format: "decimal", text: `%${k + 1}.`, left: p.left, first: l.x - p.x0 - p.left, start: 1, look: l.look };
      }
      c.count[level] = value;
      c.count.length = level + 1;
      c.at = i;
      p.list = { num: c.num, level };
      listed.push(p);
    });
  };
  run(all);
  // Where later lines start under the number itself, the words follow it after a space.
  const groups = new Map<ListLevel, FPara[]>();
  for (const p of listed) { const v = lists[nums[p.list!.num].list].levels[p.list!.level]; groups.set(v, [...(groups.get(v) ?? []), p]); }
  for (const [v, ps] of groups) {
    const flush = (p: FPara) => p.label!.hang < p.label!.x + 2;
    const wide = (p: FPara) => p.label!.textX - p.label!.x > (p.label!.text.length * 0.6 + 0.9) * p.look.size;
    if (v.format === "bullet" || !ps.some(flush) || ps.some((p) => !flush(p) && p.label!.hang < p.label!.textX - 1) || ps.some(wide)) continue;
    Object.assign(v, { flush: true, left: Math.round((ps[0].label!.x - ps[0].x0) * 20) / 20, first: 0 });
    for (const p of ps) [p.left, p.first] = [p.label!.x - p.x0, 0];
  }
  for (const l of lists) for (let k = 0; k < l.levels.length; k++) l.levels[k] ??= { format: "decimal", text: `%${k + 1}.`, left: 0, first: 0, start: 1 };
  return { lists, nums };
}
const bulletOf = (p: FPara) => bulletSign(p.label!.text, p.label!.look.font.raw);

/** Keeps the signs and numbers that really make a list; the others go back into the text. */
function settle(ps: FPara[]) {
  const all = ps.map((p, i) => ({ p, i })).filter((q) => q.p.label);
  let L = all;
  const near = (a: { p: FPara; i: number }, b: { p: FPara; i: number }) => Math.abs(a.i - b.i) < 40;
  const sameKind = (a: FPara, b: FPara) => a.label!.format === b.label!.format && a.label!.before === b.label!.before && a.label!.after === b.label!.after;
  // Letters that can also be Roman numbers follow their neighbours.
  for (const q of L) {
    const l = q.p.label!;
    if (!l.also) continue;
    const fits = (f: NumFormat, v: number) => L.some((o) => o !== q && near(o, q) && o.p.label!.before === l.before && o.p.label!.after === l.after && [o.p.label!, ...(o.p.label!.also ? [{ format: o.p.label!.also.format, values: [o.p.label!.also.value] }] : [])].some((x) => x.format === f && Math.abs(x.values[0] - v) === 1) && Math.abs(o.p.label!.x - o.p.x0 - l.x + q.p.x0) < 6);
    if (!fits(l.format!, l.values[0]) && fits(l.also.format, l.also.value)) {
      l.format = l.also.format;
      l.values = [l.also.value];
    }
  }
  for (const q of all) {
    const l = q.p.label!;
    let ok: boolean;
    const gap = (l.textX - l.x2) / l.look.size;
    if (l.bullet) ok = !l.weak || L.some((o) => o !== q && o.p.label!.text === l.text && near(o, q) && Math.abs(o.p.label!.x - l.x) < 6) || Math.abs(l.hang - l.textX) < 2 && gap > 0.5;
    else {
      const mates = L.filter((o) => o !== q && near(o, q) && sameKind(o.p, q.p));
      const v = l.values;
      const step = mates.some((o) => { const w = o.p.label!.values; return (w.length === v.length && w.slice(0, -1).every((x, k) => x === v[k]) && Math.abs(w.at(-1)! - v.at(-1)!) === 1) || (w.length === v.length - 1 && v.at(-1) === 1) || (w.length === v.length + 1 && w.at(-1) === 1); });
      ok = step || (!l.weak && gap > 0.45 && (v.length > 1 || v[0] === 1 || q.p.lines.length > 1));
    }
    if (!ok) {
      unlabel(q.p);
      L = L.filter((o) => o !== q);
    }
  }
}

/** Puts a number or sign back into the text. */
export function unlabel(p: FPara) {
  const l = p.label!;
  const at = l.x - p.x0;
  const hung = Math.abs(l.hang - l.textX) < 2 && l.textX - l.x2 > l.look.size * 0.4;
  p.items.unshift({ t: "text", text: plainSign(l.text, l.look.font.raw) + (hung ? "" : " "), look: l.look.font.symbol ? { ...l.look, font: bodyLook.font } : l.look }, ...(hung ? [{ t: "tab" as const, look: l.look }] : []));
  if (!hung && p.lines.length > 1) p.left = Math.min(...p.lines.slice(1).map((x) => x.x)) - p.x0;
  if (!hung && p.lines.length === 1) p.left = at;
  p.first = at - p.left;
  p.label = undefined;
}
// ---------------------------------------------------------------- headings

const textOf = (p: FPara) => p.items.map((i) => (i.t === "text" ? i.text : i.t === "tab" ? "\t" : "")).join("");

function headingsOf(all: FBlock[], body: Look) {
  const ps = all.filter((b): b is FPara => b.t === "p");
  interface Cand { p: FPara; key: string; size: number; bold: boolean; depth: number }
  const cands: Cand[] = [];
  const looks = (p: FPara) => {
    const t = p.items.filter((i): i is Extract<FItem, { t: "text" }> => i.t === "text" && /[\p{L}\p{N}]/u.test(i.text));
    return { bold: t.every((i) => i.look.font.bold), italic: t.every((i) => i.look.font.italic), color: t.every((i) => i.look.color === t[0].look.color) ? t[0]?.look.color : "", size: Math.max(...t.map((i) => i.look.size), 0), under: t.every((i) => i.look.underline), n: t.length };
  };
  ps.forEach((p, i) => {
    const text = textOf(p).trim();
    if (!p.lines.length || p.lines.length > 3 || text.length > 200 || !/\p{L}{2}/u.test(text) || p.label?.bullet || /\t.*\t/.test(text) || p.tabs.some((t) => t.leader)) return;
    const l = looks(p);
    if (!l.n) return;
    const larger = l.size > body.size * 1.1 + 0.2;
    const caps = text === text.toUpperCase() && /\p{L}{3}/u.test(text);
    const colored = l.color !== "" && l.color !== body.color;
    if (!larger && !l.bold && !(colored && l.size > body.size)) return;
    if (!larger && (/[.;,:]$/.test(text) || text.length > 110 || l.size < body.size - 0.6)) return;
    if (/[;,]$/.test(text)) return;
    const next = ps[i + 1];
    if (!larger) {
      // Bold lines one after the other are a list or an address.
      const prev = ps[i - 1];
      const b = (q?: FPara) => !!q && q.lines.length > 0 && looks(q).bold && !q.label && Math.abs(q.size - p.size) < 0.6 && all.indexOf(q) === all.indexOf(p) + (q === next ? 1 : -1);
      if (b(prev) && b(next)) return;
      if (!next || p.align === "right") return;
    }
    const depth = p.label && !p.label.bullet ? p.label.values.length : (/^(\d+(?:\.\d+)*)\.?\s/.exec(text)?.[1].split(".").length ?? 0);
    cands.push({ p, key: `${Math.round(l.size)}|${l.bold}|${l.italic && !larger}|${colored ? l.color : ""}|${caps && !larger}`, size: l.size, bold: l.bold, depth });
  });
  if (!cands.length) return;
  // Too many of them: then it's the look of the text, not of its headings.
  const share = cands.length / Math.max(1, ps.filter((p) => p.lines.length).length);
  const keep = share > 0.55 && ps.length > 6 ? cands.filter((c) => c.size > body.size * 1.25) : cands;
  const keys = [...new Map(keep.map((c) => [c.key, c])).values()].toSorted((a, b) => b.size - a.size || Number(b.bold) - Number(a.bold));
  // One large line at the start is the title.
  const first = keep[0];
  let level = 0;
  const levels = new Map<string, number>();
  keys.forEach((k, i) => {
    if (i === 0 && first && keep.filter((c) => c.key === k.key).length === 1 && first.key === k.key && ps.indexOf(first.p) < 6 && keep.length > 1 && first.size > body.size * 1.35) {
      first.p.title = true;
      return;
    }
    levels.set(k.key, Math.min(6, ++level));
  });
  for (const c of keep) {
    if (c.p.title) continue;
    c.p.heading = levels.get(c.key);
    c.p.keepNext = true;
  }
}
export const usualAfter = (d: FDoc) => median(d.sections.flatMap((s) => s.blocks.flatMap((b) => (b.t === "p" && b.lines.length > 1 && !b.heading ? [b.after] : []))));
