/** Lines put together into paragraphs, with their places turned into settings Word has. */
import type { Fonts } from "@/lib/word/fonts";
import type { Line, PictureItem } from "./blocks";
import { spaced } from "./blocks";
import type { FontLook, } from "./fonts";
import { type Label, labelOf } from "./labels";
import type { PWord } from "./page";
import type { Side } from "./tables";

export interface Look {
  font: FontLook;
  size: number;
  color: string;
  underline?: boolean;
  strike?: boolean;
  back?: string;
  vert?: "super" | "sub";
  link?: string;
}
export type FItem =
  | { t: "text"; text: string; look: Look }
  | { t: "tab"; look: Look }
  | { t: "break"; look: Look }
  | { t: "page" | "pages"; look: Look }
  | { t: "note"; id: number; mark?: string; look: Look }
  | { t: "picture"; pic: PictureItem; w: number; h: number; at?: { x: number; y: number; behind?: boolean } };
export interface Tab {
  at: number;
  kind: "left" | "right" | "center";
  leader?: "dot" | "underscore";
}
export interface FPara {
  t: "p";
  items: FItem[];
  align: "left" | "center" | "right" | "justify";
  left: number;
  right: number;
  first: number;
  before: number;
  after: number;
  /** A multiple of the font's line height, or exact points when below 0. */
  line: number;
  tabs: Tab[];
  heading?: number;
  title?: boolean;
  label?: Label & { look: Look; hang: number };
  list?: { num: number; level: number };
  newPage?: boolean;
  /** The page of the PDF it starts, from 0. */
  onPage?: number;
  newColumn?: boolean;
  keepNext?: boolean;
  noWidow?: boolean;
  rule?: { top?: Side; bottom?: Side };
  /** How far those lines are from the text. */
  ruleGap?: { top?: number; bottom?: number };
  back?: string;
  /** Its lines, until the pages are put together. */
  lines: Line[];
  /** Whether the next paragraph's first word would have fitted on its last line. */
  open: boolean;
  x0: number;
  x1: number;
  size: number;
  look: Look;
  chars: number;
}
export interface FCell {
  cols: number;
  rows: number;
  blocks: FBlock[];
  back?: string;
  top?: Side;
  bottom?: Side;
  left?: Side;
  right?: Side;
  valign?: "center" | "bottom";
  turn?: "up" | "down";
}
export interface FTable {
  t: "table";
  xs: number[];
  rows: { h: number; exact?: boolean; cells: (FCell & { col: number })[]; header?: boolean }[];
  /** From the left margin. */
  left: number;
  pad: number;
  top: number;
  bottom: number;
  newPage?: boolean;
  /** The page of the PDF it starts, from 0. */
  onPage?: number;
  ruled: boolean;
}
export type FBlock = FPara | FTable;

export interface Env {
  fonts: Fonts;
  /** The usual distance between lines, as a part of the size, by font and size. */
  pitch: Map<string, number>;
  /** The same inside paragraphs only. */
  inner: Map<string, number>;
  /** Most long paragraphs are set flush on both sides. */
  justified: boolean;
  /** Words seen anywhere, to put words cut by a hyphen back together. */
  seen: Set<string>;
  hyphens: boolean;
}

const lookOf = (w: PWord): Look => ({ font: w.font, size: Math.round(w.size * 2) / 2 || 1, color: w.color, ...(w.underline && { underline: true }), ...(w.strike && { strike: true }), ...(w.back && { back: w.back }), ...(w.vert && { vert: w.vert }), ...(w.link && { link: w.link }) });
const same = (a: Look, b: Look) => a.font === b.font && a.size === b.size && a.color === b.color && a.underline === b.underline && a.strike === b.strike && a.back === b.back && a.vert === b.vert && a.link === b.link;
export const wordsOf = (l: Line) => l.frags.flatMap((f) => f.words);
export const textOfLine = (l: Line) => {
  let s = "";
  const w = wordsOf(l);
  w.forEach((x, i) => (s += (i && spaced(w[i - 1], x) ? " " : "") + x.s));
  return s;
};
/** Dots that lead to a page number at the end of a line. */
const LEADS = /(?:[.…·]\s?){4,}\s*[\divxlcA-Z.–-]{0,8}$|_{8,}\d{1,4}$/;
const TICKED = /^[☐☑☒]/;

/** Word's height of a line in this font: above and below the letters, for a size of 1. */
export function lineParts(fonts: Fonts, look: { font: FontLook }, m: number) {
  const s = fonts.lineSize({ font: look.font.family, bold: look.font.bold, italic: look.font.italic });
  const h = (s.up + s.down + s.gap) * m;
  const base = m < 1 ? (s.up + s.gap) * m : s.up + s.gap * m;
  return { h, base, below: h - base, natural: s.up + s.down + s.gap };
}

const mainWord = (l: Line) => {
  const by = new Map<string, { n: number; w: PWord }>();
  for (const w of wordsOf(l)) {
    if (w.vert) continue;
    const k = `${w.font.family}|${w.size.toFixed(1)}`;
    const e = by.get(k);
    if (e) e.n += w.s.length;
    else by.set(k, { n: w.s.length, w });
  }
  return [...by.values()].toSorted((a, b) => b.n - a.n)[0]?.w ?? wordsOf(l)[0];
};
export const pitchKey = (w: PWord) => `${w.font.family}|${w.size.toFixed(1)}`;

/** How wide the first word of a line is, up to where a line could break. */
export function firstWord(l: Line): number {
  const w = wordsOf(l);
  let end = w[0].x + w[0].w;
  for (let i = 0; ; i++) {
    const cut = /^.+?[-–—/](?=.)/.exec(w[i].s);
    if (cut && i === 0) return (w[0].w * cut[0].length) / w[0].s.length;
    if (i + 1 >= w.length || spaced(w[i], w[i + 1])) break;
    end = w[i + 1].x + w[i + 1].w;
  }
  return end - w[0].x;
}
export const spaceOf = (l: Line, env: Env) => {
  const w = mainWord(l);
  return env.fonts.known(" ", { font: w.font.family, bold: w.font.bold, italic: w.font.italic }, w.size) * ((w.font.scale ?? 100) / 100) || w.size * 0.25;
};

/** Whether the first word of the next line had room at the end of this one. */
export function hadRoom(l: Line, next: Line, x0: number, x1: number, env: Env): boolean {
  const width = x1 - x0;
  const room = width - (l.x2 - Math.max(x0, l.x)) - Math.max(0, l.x - x0) * (centred(l, x0, x1) || endsWith(l, next, x0, x1) ? 0 : 1);
  const more = room - spaceOf(l, env) - firstWord(next);
  if (more <= 0.5) return false;
  const end = wordsOf(l).at(-1)!.s;
  if (/[.!?:;]["”’)]*$/.test(end)) return true;
  // The right edge can be further in than it seems. A sentence that goes on in small letters is one paragraph.
  if (/^[\p{Ll}(]/u.test(wordsOf(next)[0].s) && !labelOf(wordsOf(next))) return more > width * 0.3;
  return more > width * 0.03;
}
/** Two lines set against one edge at the right, each with a start of its own. */
const endsWith = (a: Line, b: Line, x0: number, x1: number) => Math.abs(a.x2 - b.x2) < 1.3 && Math.abs(a.x - b.x) > 6 && Math.min(a.x, b.x) - x0 > (x1 - x0) * 0.25;
export const centred = (l: { x: number; x2: number }, x0: number, x1: number) => l.x - x0 > 8 && x1 - l.x2 > 8 && Math.abs((l.x + l.x2) / 2 - (x0 + x1) / 2) < 3;

/** Lines whose spaces were made wider to fill the line. */
function stretched(lines: Line[], env: Env): boolean {
  const each = lines.flatMap((l) => {
    const w = wordsOf(l);
    const gaps = w.slice(1).flatMap((x, i) => (spaced(w[i], x) ? [x.x - w[i].x - w[i].w] : []));
    return gaps.length ? [gaps.reduce((a, b) => a + b, 0) / gaps.length / spaceOf(l, env)] : [];
  });
  return each.length > 0 && (each.some((g) => g > 1.06) || Math.max(...each) - Math.min(...each) > 0.05);
}
const allBold = (l: Line) => wordsOf(l).every((w) => w.font.bold || !/[\p{L}\d]/u.test(w.s));

function starts(cur: Line[], prev: Line, next: Line, after: Line | undefined, label: Label | null, x0: number, x1: number, env: Env): boolean {
  const a = mainWord(prev);
  const b = mainWord(next);
  if (LEADS.test(textOfLine(prev)) || TICKED.test(wordsOf(next)[0].s)) return true;
  if (wordsOf(prev)[0].panel !== wordsOf(next)[0].panel) return true;
  if (Math.abs(a.size - b.size) > Math.max(0.7, a.size * 0.07)) return true;
  const dy = next.y - prev.y;
  const own = cur.length > 1 ? prev.y - cur.at(-2)!.y : 0;
  const usual = own || (env.pitch.get(pitchKey(a)) ?? 0) * a.size;
  if (usual ? dy > usual * 1.16 + 0.6 : dy > a.size * 1.95) return true;
  if (own && dy < own * 0.82) return true;
  const l = labelOf(wordsOf(next));
  if (l) {
    if (l.bullet && !l.weak) return true;
    const out = Math.abs(l.x - prev.x) > 3 && Math.abs(l.textX - prev.x) < 3;
    if (out || (label && Math.abs(label.x - l.x) < 3 && label.bullet === l.bullet && (cur.length < 2 || l.x < prev.x - 3 || !l.weak))) return true;
    if (!l.weak && l.x <= prev.x + 1 && (l.textX - l.x2) / b.size > 0.45) return true;
  }
  const mid = centred(prev, x0, x1) && centred(next, x0, x1);
  // Lines of one width are set flush: only a paragraph does that.
  const flush = Math.abs(prev.x2 - next.x2) < 0.8 && Math.abs(prev.x - next.x) < 0.8 && prev.frags.length === 1 && prev.x2 - prev.x > (x1 - x0) * 0.4;
  // Lines that all end at one place show where the paragraph's own edge is.
  const edge = cur.length > 1 && prev.x2 - prev.x > (x1 - x0) * 0.4 && cur.every((l) => Math.abs(l.x2 - prev.x2) < 0.8) ? prev.x2 + 1 : x1;
  if (!flush && hadRoom(prev, next, x0, edge, env)) return true;
  if (mid) return prev.frags.length > 1 || next.frags.length > 1;
  if (a.color !== b.color && allBold(prev) !== allBold(next)) return true;
  if (cur.length === 1) {
    if (label) return next.x < label.x - 3 || next.x > label.textX + Math.max(6, b.size);
    if (next.x > prev.x + 3) return !after || Math.abs(after.x - prev.x) < 2 || Math.abs(after.x - next.x) > 2 ? !!after : false;
    return false;
  }
  return next.x > prev.x + 3 || next.x < prev.x - 3;
}

/** Paragraphs of the lines in one column. */
export function parasOf(lines: Line[], x0: number, x1: number, env: Env): FPara[] {
  const out: FPara[] = [];
  let cur: Line[] = [];
  let label: Label | null = null;
  const flush = () => {
    if (cur.length) out.push(paraOf(cur, label, x0, x1, env));
    cur = [];
  };
  lines.forEach((l, i) => {
    if (cur.length && starts(cur, cur.at(-1)!, l, lines[i + 1], label, x0, x1, env)) flush();
    if (!cur.length) label = labelOf(wordsOf(l));
    cur.push(l);
  });
  flush();
  return out;
}

export function paraOf(lines: Line[], label: Label | null, x0: number, x1: number, env: Env): FPara {
  const main = mainWord(lines[0]);
  const items: FItem[] = [];
  const tabs: Tab[] = [];
  const last = lines.at(-1)!;
  const rest = lines.slice(1);
  // Where its lines stand decides how it is set.
  const mids = lines.every((l) => centred(l, x0, x1) && l.frags.length === 1);
  const rights = lines.every((l) => Math.abs(l.x2 - x1) < 2.5 && l.x - x0 > 14) && (lines.length === 1 ? lines[0].frags.length === 1 && lines[0].x - x0 > (x1 - x0) * 0.3 : lines.some((l) => Math.abs(l.x - lines[0].x) > 2));
  let align: FPara["align"] = "left";
  if (!label && mids && (lines.length === 1 || lines.some((l) => Math.abs(l.x - lines[0].x) > 2))) align = "center";
  else if (!label && rights) align = "right";
  else if (!label && lines.length > 1 && lines.slice(1).every((l, i) => endsWith(lines[i], l, x0, x1))) align = "right";
  else if (rest.length && lines.slice(0, -1).every((l) => Math.abs(l.x2 - lines[0].x2) < 1.3) && stretched(lines.slice(0, -1), env) && (lines.length > 2 || env.justified) && x1 - lines[0].x2 < 200) align = "justify";
  else if (!rest.length && env.justified) align = "left";
  const flat = align === "center" || align === "right";
  let left = 0;
  let first = 0;
  if (!flat) {
    const body = rest.length ? Math.min(...rest.map((l) => l.x)) : label ? label.textX : lines[0].x;
    left = body - x0;
    first = lines[0].x - body;
    if (label && Math.abs(body - label.textX) > 3 && rest.length === 0) left = label.textX - x0;
    if (Math.abs(left) < 1.2) left = 0;
    if (Math.abs(first) < 1.2) first = 0;
  }
  const wide = Math.max(...lines.map((l) => l.x2));
  let right = align === "justify" && x1 - wide > 4 ? x1 - wide : 0;
  // One line that nearly fills the width may be a little wider in Word. It gets room to stay one line.
  const own = lines[0].x2 - lines[0].x;
  if (align === "right" && x1 - wide > 2.5) right = x1 - wide;
  if (!flat && !rest.length && own > 60 && x1 - wide < own * 0.04) right = -Math.min(18, own * 0.05);
  // The words, with tabs where the gaps are wide.
  const push = (text: string, look: Look) => {
    const p = items.at(-1);
    if (p?.t === "text" && same(p.look, look)) p.text += text;
    else items.push({ t: "text", text, look });
  };
  let skip = label ? label.words : 0;
  lines.forEach((l, n) => {
    const ws = l.frags.flatMap((f, k) => f.words.map((w, i) => ({ w, f, gap: k > 0 && i === 0 })));
    let before: PWord | null = null;
    let lead: "dot" | "underscore" | false = false;
    for (let i = 0; i < ws.length; i++) {
      const { w, f, gap } = ws[i];
      if (skip) {
        skip--;
        continue;
      }
      if (before) {
        // Dots that lead to a page number.
        let k = i;
        let dots = 0;
        while (k < ws.length && /^[.…·]+$/.test(ws[k].w.s)) dots += ws[k++].w.s.replace(/…/g, "...").length;
        if (dots > 3 && k < ws.length) {
          lead = "dot";
          i = k - 1;
          continue;
        }
        if (/^_{8,}$/.test(w.s) && i === ws.length - 2 && /^\d{1,4}$/.test(ws[i + 1].w.s)) {
          lead = "underscore";
          continue;
        }
      }
      const look = lookOf(w);
      if (before && (gap || lead)) {
        const end = f === l.frags.at(-1) && (lead || (f.x2 > x1 - 4 && !f.words.some((q) => /^[.…]{4,}$/.test(q.s))));
        const at = end ? f.x2 - x0 : w.x - x0;
        if (!tabs.some((t) => Math.abs(t.at - at) < 1.5)) tabs.push({ at, kind: end ? "right" : "left", ...(lead && { leader: lead }) });
        items.push({ t: "tab", look: { ...lookOf(before), underline: undefined, strike: undefined, back: undefined, link: undefined, vert: undefined } });
        lead = false;
      } else if (before && spaced(before, w)) {
        const p = items.at(-1);
        // The space takes the look that both words share.
        if (p?.t === "text" && (same(p.look, look) || !look.underline)) {
          if (p.look.underline && !look.underline) push(" ", look);
          else p.text += " ";
        } else push(" ", p?.t === "text" && !p.look.underline ? p.look : { ...look });
      }
      if (w.note) items.push({ t: "note", id: w.note, look });
      else push(w.s, look);
      before = w;
    }
    if (n < lines.length - 1) endLine(items, l, lines[n + 1], env);
  });
  const chars = items.reduce((s, i) => s + (i.t === "text" ? i.text.length : 0), 0);
  const dys = rest.map((l, i) => l.y - lines[i].y).toSorted((a, b) => a - b);
  const pitch = dys.length ? dys[dys.length >> 1] / main.size : (env.inner.get(pitchKey(main)) ?? 0);
  const natural = lineParts(env.fonts, main, 1).natural;
  let line = pitch ? pitch / natural : 1;
  if (Math.abs(line - 1) < 0.025) line = 1;
  if (line < 0.8 || line > 3.2) line = pitch && dys.length ? -dys[dys.length >> 1] : 1;
  const size = Math.round(main.size * 2) / 2;
  return {
    t: "p", items, align, left, right, first, before: 0, after: 0, line, tabs, lines, open: false, x0, x1, size, look: lookOf(main), chars,
    ...(lines.every((l) => wordsOf(l).every((w) => w.panel)) && { back: wordsOf(lines[0])[0].panel }),
    ...(label && { label: { ...label, look: lookOf(wordsOf(lines[0])[0]), hang: rest.length ? Math.min(...rest.map((l) => l.x)) : label.textX } }),
  };
  void last;
}

/** Between two lines of a paragraph: a space, or the two halves of a word. */
export function endLine(items: FItem[], l: Line, next: Line, env: Env) {
  const p = items.findLast((i) => i.t === "text");
  if (!p || p !== items.at(-1) || p.t !== "text") return;
  const w = wordsOf(l).at(-1)!.s;
  const n = wordsOf(next)[0].s;
  if (/\p{L}[-\u2010]$/u.test(w) && /^\p{Ll}/u.test(n)) {
    const a = /[\p{L}\p{N}]+[-\u2010]$/u.exec(p.text)?.[0].slice(0, -1).toLowerCase() ?? "";
    const b = /^[\p{L}\p{N}]+/u.exec(n)?.[0].toLowerCase() ?? "";
    const keep = env.seen.has(`${a}-${b}`) ? true : env.seen.has(a + b) ? false : !env.hyphens;
    if (!keep) p.text = p.text.slice(0, -1);
    return;
  }
  if (/[\p{L}\p{N}][-\u2010–—/]$/u.test(w)) return;
  if (/[\u3040-\u30ff\u4e00-\u9fff]$/.test(w) && /^[\u3040-\u30ff\u4e00-\u9fff]/.test(n)) return;
  if (!p.text.endsWith(" ")) p.text += " ";
}
