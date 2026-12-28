/**
 * What stands on a PDF page: words with their font and colour, lines, boxes, pictures and links.
 * It follows the page's own drawing orders, so nothing is guessed yet. All measures are in points from the top left.
 */
import type { PDFPageProxy } from "pdfjs-dist";
import { Fonts } from "@/lib/word/fonts";
import { type FontLook, lookOfFont } from "./fonts";
import { counter } from "./ink";

export interface PWord {
  s: string;
  x: number;
  /** The line the letters stand on. */
  y: number;
  w: number;
  size: number;
  font: FontLook;
  color: string;
  /** It touches the word before it, so there's no space between them. */
  glue?: boolean;
  /** Drawn as a header, a footer or decoration, says the file. */
  extra?: boolean;
  /** The file's own mark for the part this word belongs to. */
  mark?: number;
  link?: string;
  underline?: boolean;
  strike?: boolean;
  back?: string;
  vert?: "super" | "sub";
  /** The mark of a footnote. */
  note?: number;
  /** The colour of a panel that its whole paragraph stands on. */
  panel?: string;
  /** The drawing orders it came from, for turned text. */
  ops?: number[];
  turn?: number;
}

/** A filled or outlined box, or a straight line (one side under 3 points). */
export interface PBox {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  lw: number;
  /** Its place among the page's drawing orders. */
  op: number;
}

export interface PPicture {
  x: number;
  y: number;
  w: number;
  h: number;
  /** PDF.js's name for the picture, or the picture itself. */
  id: string | object;
  /** Its corners as a matrix, for turned and mirrored pictures. */
  m: number[];
  op: number;
  /** The photo's own number in the file, for large ones. Two pages with one number show the same photo. */
  ref?: string;
}

export interface PLink {
  x: number;
  y: number;
  w: number;
  h: number;
  url: string;
}

export interface PPage {
  n: number;
  w: number;
  h: number;
  words: PWord[];
  /** Words that run up, down or at an angle. */
  turned: PWord[];
  boxes: PBox[];
  /** Curves and slanted lines: parts of a drawing. */
  art: PBox[];
  pictures: PPicture[];
  links: PLink[];
  /** Letters the file gives no meaning for. */
  unread: { x: number; y: number }[];
  /** Drawing orders for colours that run into each other. */
  shades: number[];
  /** The name of each drawing order's first thing, see ink.ts. */
  ink: number[];
  /** The words lie unseen over a scan. */
  scanned: boolean;
}

type M = number[];
export const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const at = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
/** Drawings with more parts than this are maps or plans. */
const MOST = 20000;

interface Glyph {
  unicode: string;
  width: number;
  isSpace: boolean;
}
interface State {
  m: M;
  fill: string;
  stroke: string;
  lw: number;
  font: string;
  size: number;
  char: number;
  word: number;
  scale: number;
  rise: number;
  leading: number;
  mode: number;
  /** What can be seen: left, top, right, bottom. */
  clip: [number, number, number, number];
  /** The clip isn't a plain rectangle. */
  odd: boolean;
  blend: boolean;
}
interface Letter {
  s: string;
  x: number;
  y: number;
  w: number;
  size: number;
  font: FontLook;
  color: string;
  turn: number;
  hidden: boolean;
  extra: boolean;
  mark?: number;
  op: number;
  /** A font drawn letter by letter, without a size of its own. */
  drawn?: string;
}
interface Cover {
  x: number;
  y: number;
  x2: number;
  y2: number;
  op: number;
}

const hex = (a: unknown): string => (typeof a === "string" && /^#[0-9a-f]{6}/i.test(a) ? a.slice(1, 7).toUpperCase() : "000000");

export async function readPage(page: PDFPageProxy, OPS: Record<string, number>): Promise<PPage> {
  const list = await page.getOperatorList();
  const view = page.getViewport({ scale: 1 });
  const out: PPage = { n: page.pageNumber, w: view.width, h: view.height, words: [], turned: [], boxes: [], art: [], pictures: [], links: [], shades: [], ink: [], unread: [], scanned: false };
  let st: State = { m: view.transform, fill: "000000", stroke: "000000", lw: 1, font: "", size: 10, char: 0, word: 0, scale: 1, rise: 0, leading: 0, mode: 0, clip: [-1e6, -1e6, 1e6, 1e6], odd: false, blend: false };
  const stack: State[] = [];
  let tm: M = [1, 0, 0, 1, 0, 0];
  let lineX = 0;
  let lineY = 0;
  let x = 0;
  let y = 0;
  const marks: { extra: boolean; id?: number }[] = [];
  const letters: Letter[] = [];
  const fonts = new Map<string, { look: FontLook; k: number; type3: boolean }>();
  const fontOf = (id: string) => {
    let f = fonts.get(id);
    if (!f) {
      let o: { name?: string; fontMatrix?: number[]; isType3Font?: boolean; isSerifFont?: boolean; isMonospace?: boolean; bold?: boolean; italic?: boolean; black?: boolean } = {};
      try {
        o = (page.commonObjs.has(id) ? page.commonObjs.get(id) : page.objs.get(id)) as typeof o;
      } catch {
        // A font that didn't load still has its letters.
      }
      f = { look: lookOfFont(o), k: o.fontMatrix?.[0] || 0.001, type3: !!o.isType3Font };
      fonts.set(id, f);
    }
    return f;
  };
  const alphaOf = (g: [string, unknown][]) => g.find(([k]) => k === "ca")?.[1];
  let see = 1;
  const seen: number[] = [];

  const covers: Cover[] = [];
  const next = counter(OPS);
  out.ink = list.fnArray.map((f, i) => next(f, list.argsArray[i])?.[0] ?? 0);
  let clipNext = false;

  const show = (glyphs: (Glyph | number)[], op: number) => {
    const f = fontOf(st.font);
    const adv = st.size * f.k;
    const base = mul(st.m, tm);
    const turn = Math.atan2(base[1], base[0]);
    const mark = marks.at(-1);
    const extra = marks.some((k) => k.extra);
    for (const g of glyphs) {
      if (typeof g === "number") {
        x -= (g * st.size * st.scale) / 1000;
        continue;
      }
      const w = g.width * adv;
      const [px, py] = at(base, x, y + st.rise);
      const long = Math.hypot(base[0], base[1]) * w * st.scale;
      const size = Math.abs(st.size) * Math.hypot(base[2], base[3]) * (f.type3 ? 1 : 1);
      let s = f.look.symbol ? signOf(clean(g.unicode), f.look.raw) : clean(g.unicode);
      // This family of maths fonts keeps its full stop and comma under other keys.
      if ((s === ":" || s === ";") && /^r?mtmi/i.test(f.look.raw)) s = s === ":" ? "." : ",";
      // Letters of formulas are ordinary letters set in italics.
      const math = g.unicode.length === 2 && g.unicode >= "\u{1d434}" && g.unicode <= "\u{1d7ff}" && /[a-zα-ω]/i.test(s);
      // Some files keep a comma where others keep the space, so only the letter's meaning counts.
      const blank = g.isSpace && !s.trim();
      if (!s && !blank) out.unread.push({ x: px, y: py });
      const [cx, cy] = [px + (Math.cos(turn) * long) / 2, py + (Math.sin(turn) * long) / 2];
      const out2 = cx < st.clip[0] - 1.5 || cx > st.clip[2] + 1.5 || cy < st.clip[1] - 1.5 || cy > st.clip[3] + size;
      if ((s || blank) && see > 0.02 && !out2) letters.push({ op, ...(f.type3 && { drawn: st.font }), s: blank ? " " : s, x: px, y: py, w: long, size, font: math ? slanted(f.look) : f.look, color: st.fill === "pattern" ? "000000" : st.fill, turn, hidden: st.mode === 3 || st.mode === 7, extra, mark: mark?.id });
      x += (w + st.char + (g.isSpace ? st.word : 0)) * st.scale;
    }
  };

  const { fnArray, argsArray } = list;
  for (let i = 0; i < fnArray.length; i++) {
    const f = fnArray[i];
    // biome-ignore lint: PDF.js gives each order its own list of values.
    const g = argsArray[i] as never as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
    switch (f) {
      case OPS.save: stack.push({ ...st }); seen.push(see); break;
      case OPS.restore: st = stack.pop() ?? st; see = seen.pop() ?? 1; break;
      case OPS.transform: st.m = mul(st.m, g); break;
      case OPS.paintFormXObjectBegin: stack.push({ ...st }); seen.push(see); if (g?.[0]) st.m = mul(st.m, g[0]); break;
      case OPS.paintFormXObjectEnd: st = stack.pop() ?? st; see = seen.pop() ?? 1; break;
      case OPS.beginAnnotation: stack.push({ ...st }); seen.push(see); if (g?.[2]) st.m = mul(st.m, g[2]); if (g?.[3]) st.m = mul(st.m, g[3]); break;
      case OPS.endAnnotation: st = stack.pop() ?? st; see = seen.pop() ?? 1; break;
      case OPS.setGState: { const a = alphaOf(g[0]); if (typeof a === "number") see = a; for (const [k, v] of g[0]) { if (k === "LW") st.lw = v; if (k === "Font") [st.font, st.size] = v; if (k === "BM") st.blend = v !== "source-over"; } break; }
      case OPS.clip: case OPS.eoClip: clipNext = true; break;
      case OPS.setLineWidth: st.lw = g[0]; break;
      case OPS.setFillRGBColor: st.fill = hex(g[0]); break;
      case OPS.setFillColorN: st.fill = "pattern"; break;
      case OPS.setStrokeColorN: st.stroke = "808080"; break;
      case OPS.setStrokeRGBColor: st.stroke = hex(g[0]); break;
      case OPS.beginText: tm = [1, 0, 0, 1, 0, 0]; x = y = lineX = lineY = 0; break;
      case OPS.setFont: st.font = g[0]; st.size = g[1]; break;
      case OPS.setCharSpacing: st.char = g[0]; break;
      case OPS.setWordSpacing: st.word = g[0]; break;
      case OPS.setHScale: st.scale = g[0] / 100; break;
      case OPS.setTextRise: st.rise = g[0]; break;
      case OPS.setLeading: st.leading = -g[0]; break;
      case OPS.setTextRenderingMode: st.mode = g[0]; break;
      case OPS.setTextMatrix: tm = Array.from((Array.isArray(g[0]) || ArrayBuffer.isView(g[0]) ? g[0] : g) as number[]); x = y = lineX = lineY = 0; break;
      case OPS.moveText: x = lineX += g[0]; y = lineY += g[1]; break;
      case OPS.setLeadingMoveText: st.leading = g[1]; x = lineX += g[0]; y = lineY += g[1]; break;
      case OPS.nextLine: x = lineX; y = lineY += st.leading; break;
      case OPS.showText: case OPS.showSpacedText: show(g[0], i); break;
      case OPS.beginMarkedContent: marks.push({ extra: g[0] === "Artifact" }); break;
      case OPS.beginMarkedContentProps: marks.push({ extra: g[0] === "Artifact", id: typeof g[1] === "number" ? g[1] : typeof g[1]?.id === "string" ? Number(/(\d+)$/.exec(g[1].id)?.[1]) : undefined }); break;
      case OPS.endMarkedContent: marks.pop(); break;
      case OPS.constructPath: if (see > 0.02 && out.boxes.length + out.art.length < MOST) path(out, st, g[0], g[1]?.[0], OPS, i, see > 0.6 ? covers : null); if (clipNext) clipTo(st, g[1]?.[0]); clipNext = false; break;
      case OPS.paintImageXObject: case OPS.paintInlineImageXObject: case OPS.paintImageMaskXObject: {
        const p = around(st.m);
        const id = f === OPS.paintImageXObject ? g[0] : g[0]?.data && typeof g[0].data === "string" ? g[0].data : g[0];
        if (f === OPS.paintImageMaskXObject) out.art.push({ ...p, fill: st.fill, lw: 0, op: i });
        else if (p.w > 1 && p.h > 1) {
          // Only the part that can be seen.
          const [x0, y0, x2, y2] = [Math.max(p.x, st.clip[0]), Math.max(p.y, st.clip[1]), Math.min(p.x + p.w, st.clip[2]), Math.min(p.y + p.h, st.clip[3])];
          if (x2 - x0 > 1 && y2 - y0 > 1) out.pictures.push({ x: x0, y: y0, w: x2 - x0, h: y2 - y0, id, m: st.m, op: i });
          if (see > 0.9 && p.w * p.h > out.w * out.h * 0.7) for (const l of letters) l.hidden = true;
        }
        break;
      }
      case OPS.paintSolidColorImageMask: { const p = around(st.m); out.boxes.push({ ...p, fill: st.fill, lw: 0, op: i }); break; }
      case OPS.paintImageMaskXObjectGroup: case OPS.paintImageMaskXObjectRepeat: break;
      case OPS.shadingFill: out.shades.push(i); break;
    }
  }

  // What a later box hides isn't on the page any more.
  if (covers.length) {
    const under = (x: number, y: number, op: number) => covers.some((c) => c.op > op && x > c.x && x < c.x2 && y > c.y && y < c.y2);
    const rest = letters.filter((l) => !under(l.x + l.w / 2, l.y - l.size * 0.25, l.op));
    if (rest.length) letters.splice(0, letters.length, ...rest);
    const within = (b: PBox) => covers.some((c) => c.op > b.op && b.x > c.x + 0.3 && b.x + b.w < c.x2 - 0.3 && b.y > c.y + 0.3 && b.y + b.h < c.y2 - 0.3);
    out.boxes = out.boxes.filter((b) => !within(b));
    out.art = out.art.filter((b) => !within(b));
  }
  sizeDrawn(letters);

  // A scan with its words laid unseen on top is read from those words.
  const hidden = letters.filter((l) => l.hidden && l.s !== " ").length;
  const plain = letters.filter((l) => !l.hidden && l.s !== " ").length;
  out.scanned = hidden > 20 && plain < hidden * 0.1;
  const words = toWords(letters.filter((l) => out.scanned || !l.hidden));
  for (const w of words) (Math.abs(w.turn) < 0.035 ? out.words : out.turned).push(w);
  for (const w of out.words) delete w.turn;

  for (const a of await page.getAnnotations()) {
    if (a.subtype !== "Link") continue;
    const url = a.url ?? a.unsafeUrl;
    if (!url || !/^(https?|mailto|tel|ftp):/i.test(url)) continue;
    const [p, q] = [view.convertToViewportPoint(a.rect[0], a.rect[1]), view.convertToViewportPoint(a.rect[2], a.rect[3])];
    out.links.push({ x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]), url });
  }
  for (const l of out.links)
    for (const w of out.words) {
      const [cx, cy] = [w.x + w.w / 2, w.y - w.size * 0.3];
      if (cx > l.x && cx < l.x + l.w && cy > l.y && cy < l.y + l.h) w.link = l.url;
    }
  for (const q of out.pictures) if (q.w * q.h > out.w * out.h * 0.3 && typeof q.id === "string") q.ref = await refOf(page, q.id);
  return out;
}

/** The number of a photo, once PDF.js has it. A photo that never comes has none. */
const refOf = (page: PDFPageProxy, id: string) =>
  new Promise<string | undefined>((done) => {
    const wait = setTimeout(done, 3000);
    const objs = (id.startsWith("g_") ? page.commonObjs : page.objs) as { get: (id: string, f: (o: { ref?: unknown } | null) => void) => void };
    objs.get(id, (o) => {
      clearTimeout(wait);
      done(o?.ref ? String(o.ref) : undefined);
    });
  });

const DINGBATS = "✁✂✃✄☎✆✇✈✉☛☞✌✍✎✏✐✑✒✓✔✕✖✗✘✙✚✛✜✝✞✟✠✡✢✣✤✥✦✧★✩✪✫✬✭✮✯✰✱✲✳✴✵✶✷✸✹✺✻✼✽✾✿❀❁❂❃❄❅❆❇❈❉❊❋●❍■❏❐❑❒▲▼◆❖◗❘❙❚❛❜❝❞";
const BRACKETS = "⎛⎜⎝⎡⎢⎣⎧⎨⎩⎪⎮⎞⎟⎠⎤⎥⎦⎫⎬⎭";
/** Letters of picture fonts that the file names by their key only. */
function signOf(s: string, raw: string): string {
  if (s.length !== 1) return s;
  const c = s.charCodeAt(0);
  if (c >= 0xf8eb && c <= 0xf8fe) return BRACKETS[c - 0xf8eb];
  if (c > 0x20 && c < 0x7f) {
    if (/dingbats/i.test(raw)) return [...DINGBATS][c - 0x21] ?? s;
    if (/wingdings|webdings/i.test(raw)) return String.fromCharCode(0xf000 + c);
  }
  // Private codes of other fonts mean nothing in Word.
  return c >= 0xe000 && c < 0xf000 ? "" : s;
}

const slants = new WeakMap<FontLook, FontLook>();
function slanted(l: FontLook): FontLook {
  let s = slants.get(l);
  if (!s) slants.set(l, (s = { ...l, italic: true }));
  return s;
}

/** Letters that Word can hold. Private signs and control letters break a file. */
function clean(s: string): string {
  let out = "";
  for (const ch of s ?? "") {
    const c = ch.codePointAt(0)!;
    if (c < 32 || (c >= 0x7f && c < 0xa0) || (c >= 0xd800 && c <= 0xdfff) || c === 0xfffe || c === 0xffff || c === 0xfffd || c === 0xad) {
      if (c === 9 || c === 10 || c === 13) out += " ";
      else if (c === 0xad) out += "-";
      continue;
    }
    out += LIGATURES[ch] ?? (c >= 0x1d400 && c <= 0x1d7ff ? ch.normalize("NFKC") : ch);
  }
  return out;
}
const LIGATURES: Record<string, string> = { "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "ﬅ": "st", "ﬆ": "st", "\u00a0": " " };

const around = (m: M) => {
  const p = [at(m, 0, 0), at(m, 1, 0), at(m, 0, 1), at(m, 1, 1)];
  const x = Math.min(...p.map((q) => q[0]));
  const y = Math.min(...p.map((q) => q[1]));
  return { x, y, w: Math.max(...p.map((q) => q[0])) - x, h: Math.max(...p.map((q) => q[1])) - y };
};

/** Narrows what can be seen to a path. */
function clipTo(st: State, d: ArrayLike<number> | null | undefined) {
  if (!d?.length) return;
  const xs: number[] = [];
  const ys: number[] = [];
  let bent = false;
  for (let k = 0; k < d.length; ) {
    const c = d[k++];
    const n = c < 2 ? 2 : c === 2 ? 6 : c === 3 ? 4 : 0;
    if (c === 2 || c === 3) bent = true;
    for (let j = 0; j < n; j += 2) {
      const p = at(st.m, d[k + j], d[k + j + 1]);
      xs.push(p[0]);
      ys.push(p[1]);
    }
    k += n;
  }
  if (!xs.length) return;
  const [x, y, x2, y2] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  if (bent || xs.some((v, i) => Math.min(v - x, x2 - v) > 0.6 || Math.min(ys[i] - y, y2 - ys[i]) > 0.6)) st.odd = true;
  st.clip = [Math.max(st.clip[0], x), Math.max(st.clip[1], y), Math.min(st.clip[2], x2), Math.min(st.clip[3], y2)];
}

const measure = new Fonts();
/** Fonts made of drawings have no size. The widths of their letters tell it. */
function sizeDrawn(letters: Letter[]) {
  const by = new Map<string, Letter[]>();
  for (const l of letters) {
    if (!l.drawn) continue;
    const list = by.get(l.drawn);
    if (list) list.push(l);
    else by.set(l.drawn, [l]);
  }
  for (const list of by.values()) {
    const each = list.flatMap((l) => {
      const w = l.s.trim() ? measure.known(l.s, { font: "Times New Roman", bold: false, italic: false }, 1) : 0;
      return w > 0.1 && l.w > 0 ? [l.w / w] : [];
    }).toSorted((a, b) => a - b);
    const size = each[each.length >> 1];
    if (size) for (const l of list) l.size = Math.round(size * 2) / 2;
  }
}

function path(out: PPage, st: State, op: number, d: ArrayLike<number> | null | undefined, OPS: Record<string, number>, i: number, covers: Cover[] | null) {
  if (!d) return;
  const stroke = [OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(op);
  const fill = [OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(op);
  if (!stroke && !fill) return;
  const lw = Math.max(0.1, st.lw * Math.sqrt(Math.abs(st.m[0] * st.m[3] - st.m[1] * st.m[2])));
  const look = { ...(fill && { fill: st.fill }), ...(stroke && { stroke: st.stroke }), lw: stroke ? lw : 0, op: i };
  let pts: [number, number][] = [];
  let bent = false;
  const end = () => {
    if (pts.length > 1) {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      let [x, y] = [Math.min(...xs), Math.min(...ys)];
      let [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
      const [cx, cy, cx2, cy2] = st.clip;
      if (x > cx2 + 0.5 || x + w < cx - 0.5 || y > cy2 + 0.5 || y + h < cy - 0.5) {
        pts = [];
        bent = false;
        return;
      }
      const straight = !bent && pts.every((p, i) => !i || Math.abs(p[0] - pts[i - 1][0]) < 0.6 || Math.abs(p[1] - pts[i - 1][1]) < 0.6);
      // A box drawn as four or five corners, and a line drawn as two.
      const closed = pts.length <= 6 && pts.every((p) => (Math.abs(p[0] - x) < 0.6 || Math.abs(p[0] - x - w) < 0.6) && (Math.abs(p[1] - y) < 0.6 || Math.abs(p[1] - y - h) < 0.6));
      if (fill) {
        const [x2, y2] = [Math.min(x + w, cx2 + 0.3), Math.min(y + h, cy2 + 0.3)];
        x = Math.max(x, cx - 0.3);
        y = Math.max(y, cy - 0.3);
        w = Math.max(0, x2 - x);
        h = Math.max(0, y2 - y);
      }
      if (straight && (closed || w < 0.6 || h < 0.6)) {
        if (fill && covers && !st.odd && !st.blend && st.fill !== "pattern" && w > 12 && h > 5) covers.push({ x, y, x2: x + w, y2: y + h, op: i });
        if (fill || pts.length === 2 || w < 0.6 || h < 0.6 || pts.length > 3) out.boxes.push({ x, y, w, h, ...look });
      } else if (straight && stroke && !fill) for (let k = 1; k < pts.length; k++) out.boxes.push({ x: Math.min(pts[k - 1][0], pts[k][0]), y: Math.min(pts[k - 1][1], pts[k][1]), w: Math.abs(pts[k - 1][0] - pts[k][0]), h: Math.abs(pts[k - 1][1] - pts[k][1]), stroke: st.stroke, lw, op: i });
      else out.art.push({ x, y, w, h, ...look });
    }
    pts = [];
    bent = false;
  };
  for (let k = 0; k < d.length; ) {
    const c = d[k++];
    if (c === 0) {
      end();
      pts = [at(st.m, d[k], d[k + 1])];
      k += 2;
    } else if (c === 1) {
      pts.push(at(st.m, d[k], d[k + 1]));
      k += 2;
    } else if (c === 2 || c === 3) {
      for (let j = 0; j < (c === 2 ? 6 : 4); j += 2) pts.push(at(st.m, d[k + j], d[k + j + 1]));
      k += c === 2 ? 6 : 4;
      bent = true;
    } else if (c === 4) {
      if (pts.length) pts.push(pts[0]);
    } else break;
  }
  end();
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/** Dots, or a long line of underscores before the last number. */
const LEAD = /[.…]{4,}|_{8,}(?=\d{1,4}$)/;

/** Dots that lead to a page number are words of their own. */
function undot<T extends PWord & { turn: number }>(w: T, at: number[]): T[] {
  if (!LEAD.test(w.s) || !/[^.…]/.test(w.s) || Math.abs(w.turn) > 0.03 || at.length !== w.s.length) return [w];
  const out: T[] = [];
  let from = 0;
  for (const m of w.s.matchAll(new RegExp(LEAD, "g"))) {
    for (const [a, b] of [[from, m.index], [m.index, m.index + m[0].length]]) if (b > a) out.push({ ...w, s: w.s.slice(a, b), x: w.x + at[a], w: (at[b] ?? w.w) - at[a], ...(out.length && { glue: true }) });
    from = m.index + m[0].length;
  }
  if (from < w.s.length) out.push({ ...w, s: w.s.slice(from), x: w.x + at[from], w: w.w - at[from], glue: true });
  return out;
}

/** Letters put together into words, in the order they were drawn. */
function toWords(letters: Letter[]): (PWord & { turn: number })[] {
  const out: (PWord & { turn: number })[] = [];
  let cur: (PWord & { turn: number; end: number; gaps: number[] }) | null = null;
  let space = false;
  const placed = new Map<string, { x: number; y: number; w: PWord }[]>();
  let at: number[] = [];
  let ops = new Set<number>();
  const keep = (l: Letter, w: PWord) => {
    const key = `${l.s}|${Math.round(l.x / 3)}|${Math.round(l.y / 3)}`;
    const list = placed.get(key);
    if (list) list.push({ x: l.x, y: l.y, w });
    else placed.set(key, [{ x: l.x, y: l.y, w }]);
  };
  const twinOf = (l: Letter) => {
    const [i, j] = [Math.round(l.x / 3), Math.round(l.y / 3)];
    const near = Math.min(1.4, l.size * 0.13);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of placed.get(`${l.s}|${a}|${b}`) ?? []) if (Math.abs(p.x - l.x) < near && Math.abs(p.y - l.y) < near && Math.abs(p.w.size - l.size) < 0.1) return p.w;
  };
  const close = () => {
    if (cur) {
      const { end: _e, gaps: _g, ...w } = cur;
      if (Math.abs(w.turn) > 0.03) w.ops = [...ops];
      if (RTL.test(w.s) && w.s.length > 1) w.s = [...w.s].reverse().join("").normalize("NFKC");
      out.push(...undot(w, at));
    }
    cur = null;
  };
  for (const l of letters) {
    if (l.s === " " || !l.s.trim()) {
      close();
      space = true;
      continue;
    }
    // Distance along the line and across it, for text at any angle.
    const [c, s] = [Math.cos(l.turn), Math.sin(l.turn)];
    // Bold made by drawing the same letters twice.
    const twin = twinOf(l);
    if (twin) {
      if (!twin.font.bold) twin.font = { ...twin.font, bold: true };
      continue;
    }
    if (cur) {
      const along: number = (l.x - cur.x) * c + (l.y - cur.y) * s;
      const across: number = (l.y - cur.y) * c - (l.x - cur.x) * s;
      const gap = along - cur.end;
      const fits = Math.abs(l.turn - cur.turn) < 0.03 && Math.abs(across) < cur.size * 0.08 && gap > -cur.size * 0.3 && gap < Math.max(1, cur.size * 0.16);
      const same = l.font === cur.font && Math.abs(l.size - cur.size) < 0.3 && l.color === cur.color && l.mark === cur.mark;
      if (fits && same) {
        for (let k = 0; k < l.s.length; k++) at.push(along);
        ops.add(l.op);
        cur.s += l.s;
        cur.end = along + l.w;
        cur.w = cur.end;
        keep(l, cur);
        continue;
      }
      close();
    }
    cur = { s: l.s, x: l.x, y: l.y, w: l.w, size: l.size, font: l.font, color: l.color, turn: l.turn, end: l.w, gaps: [], ...(l.extra && { extra: true }), ...(l.mark !== undefined && { mark: l.mark }), ...(!space && { glue: true }) };
    at = Array.from(l.s, () => 0);
    ops = new Set([l.op]);
    keep(l, cur);
    space = false;
  }
  close();
  return out;
}
