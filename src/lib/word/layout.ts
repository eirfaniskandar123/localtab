/**
 * Puts a Word file on pages. Lines break where Word breaks them, because words are measured with the widths of
 * the font the file asks for. Everything becomes strips (a line of text, or a row of a table) that are stacked
 * from the top of a column to its bottom.
 */
import { hasRtl, visualOrder } from "./bidi";
import type { Fonts, Look } from "./fonts";
import type { Block, Cell, Doc, Drawing, Edge, Edges, Para, Part, Section, Table } from "./model";
import { formatNumber } from "./styles";
import { type Numbers, sizeOf, type Tok, tokens } from "./tokens";

/** What gets drawn. x and y are from the top left, and y of text is the line it stands on. */
export type Op =
  | { k: "text"; x: number; y: number; text: string; look: Look; size: number; w: number; /** Extra room for each space. */ wide?: number; spacing?: number; color?: string }
  | { k: "rect"; x: number; y: number; w: number; h: number; color: string }
  | { k: "line"; x: number; y: number; dx: number; dy: number; w: number; color: string; style?: "dotted" | "dash" | "wave" }
  | { k: "picture"; x: number; y: number; w: number; h: number; ref: string; crop?: [number, number, number, number]; alt?: string }
  | { k: "shape"; x: number; y: number; w: number; h: number; shape: NonNullable<Part["shape"]> }
  | { k: "group"; x: number; y: number; w: number; h: number; turn: number; ops: Op[] }
  | { k: "link"; x: number; y: number; w: number; h: number; to: string }
  | { k: "mark"; x: number; y: number; name: string }
  | { k: "heading"; x: number; y: number; level: number; text: string };

export interface Page {
  w: number;
  h: number;
  ops: Op[];
  back?: string;
}

interface Strip {
  /** Room above. It's left out at the top of a page. */
  before: number;
  after: number;
  /** Moved down past a picture. */
  push?: number;
  h: number;
  /** Extra line spacing at its end, which may hang below the page. */
  hang?: number;
  /** Its room is added to its neighbour's. */
  sum?: boolean;
  ops: Op[];
  /** No page may end after it. */
  glue?: boolean;
  /** What must start after it. */
  hard?: "page" | "column";
  /** A new page starts in front of it. */
  fresh?: boolean;
  notes?: string[];
  floats?: Drawing[];
  /** Rows that come back at the top of the next page. */
  repeat?: Strip[];
  /** Cuts it at a height. */
  split?: (room: number, force?: boolean) => [Strip, Strip] | null;
  /** The first word of the line, to lay the rest out again when the room changes. */
  at?: number;
  block?: number;
  first?: boolean;
  /** Bigger than its place, so it's kept whole. */
  whole?: boolean;
}

interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  across?: boolean;
}

/** Room for a line: where it starts and ends, and how far down it moved to find that. */
type Room = (y: number, h: number) => { x0: number; x1: number; y: number };

const EPS = 0.12;
/** The room between two strips: the larger of what they ask for, unless the file adds them up. */
const between = (a: Strip | undefined, b: Strip) => (b.push ?? 0) + (!a ? b.before : a.sum || b.sum ? a.after + b.before : Math.max(a.after, b.before));
const total = (s: Strip[]) => s.reduce((a, x, i) => a + between(s[i - 1], x) + x.h, 0) + (s.at(-1)?.after ?? 0);
const shift = (ops: Op[], dx: number, dy: number): Op[] => (dx || dy ? ops.map((o) => ({ ...o, x: o.x + dx, y: o.y + dy })) : ops);
const edgeOn = (e?: Edge) => (e && e.style !== "none" && e.w > 0 ? e : undefined);
const sameEdges = (a?: Edges, b?: Edges) => a === b || JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

export interface LayoutResult {
  pages: Page[];
  /** The pages that start with a break of the file's own, in order. The first page is one of them. */
  forced: number[];
}

export function layoutWord(doc: Doc, fonts: Fonts): LayoutResult {
  let l = new Layout(doc, fonts, { pages: 1, sections: [] }, new Map());
  l.run();
  // Page totals in the text, and pictures that stand above text already placed, need a second go.
  for (let i = 0; i < 2 && (l.wantsPages || l.late.size); i++) {
    const n = new Layout(doc, fonts, { pages: l.pages.length, sections: l.sectionPages }, l.late);
    n.run();
    const same = n.pages.length === l.pages.length;
    l = n;
    if (same) break;
  }
  l.finish();
  return { pages: l.pages, forced: l.forced };
}

interface PageState extends Page {
  section: Section;
  sectionIndex: number;
  number: string;
  /** Behind the text and in front of it. */
  under: { z: number; ops: Op[] }[];
  over: { z: number; ops: Op[] }[];
  holes: Hole[];
  top: number;
  bottom: number;
  notes: Strip[];
  first: boolean;
  index: number;
  odd: boolean;
}

class Layout {
  pages: PageState[] = [];
  forced: number[] = [];
  wantsPages = false;
  sectionPages: number[] = [];
  /** Holes that belong to text above, by page. */
  late = new Map<number, Hole[]>();
  private toks = new WeakMap<Para, Tok[]>();
  private page!: PageState;
  private column = 0;
  private y = 0;
  /** Where the columns of this section start on the page. */
  private colTop = 0;
  private colBottom = 0;
  private lowest = 0;
  private fresh = true;
  private lastAfter = 0;
  private last: Strip | undefined;
  private carry: Strip[] = [];
  private number = 0;
  private nowPage = "1";

  constructor(
    private doc: Doc,
    private fonts: Fonts,
    private guess: { pages: number; sections: number[] },
    private early: Map<number, Hole[]>,
  ) {}

  // ---- Lines -------------------------------------------------------------------------------------------------

  private numbers(section = 0): Numbers {
    return { page: this.nowPage, pages: this.guess.pages, sectionPages: this.guess.sections[section] ?? 1 };
  }

  private tokensOf(p: Para): Tok[] {
    const fields = p.items.some((i) => i.t === "field");
    if (fields && p.items.some((i) => i.t === "field" && i.kind !== "page")) this.wantsPages = true;
    let t = fields ? undefined : this.toks.get(p);
    if (!t) this.toks.set(p, (t = tokens(p, this.fonts, this.numbers())));
    return t;
  }

  /** The end of the line that starts at word i, and where each word stands. */
  private line(toks: Tok[], i: number, p: Para, x0: number, x1: number, first: boolean) {
    const { props } = p;
    const start = x0 + props.left + (first ? props.first : 0);
    let limit = x1 - props.right;
    if (limit - start < 6) limit = start + 6;
    const stops = props.tabs.filter((s) => s.kind !== "clear" && s.kind !== "bar").toSorted((a, b) => a.at - b.at);
    const hang = props.first < 0 ? props.left : undefined;
    const every = this.doc.tabEvery;
    const lastStop = stops.at(-1)?.at ?? 0;

    interface Seg {
      x: number;
      kind: "left" | "center" | "right" | "decimal";
      stop: number;
      w: number;
      /** Without the spaces at its end. */
      solid: number;
      /** Up to the point. */
      point?: number;
      from: number;
      leader?: { ch: "dot" | "hyphen" | "underscore"; from: number; tok: Tok };
    }
    const begin = (s: Seg, w = s.solid) =>
      s.kind === "left" ? s.x : s.kind === "right" ? Math.max(s.x, s.stop - w) : s.kind === "center" ? Math.max(s.x, s.stop - w / 2) : Math.max(s.x, s.stop - (s.point ?? w));
    const next = (x: number): { at: number; kind: Seg["kind"]; leader?: "dot" | "hyphen" | "underscore"; own: boolean } => {
      const rel = x - x0;
      const own = stops.find((s) => s.at > rel + 0.05);
      if (hang !== undefined && hang > rel + 0.05 && (!own || own.at >= hang)) return { at: x0 + hang, kind: "left", own: true };
      if (own) return { at: x0 + own.at, kind: own.kind as Seg["kind"], leader: own.leader, own: true };
      return { at: x0 + (Math.floor((Math.max(rel, lastStop > rel ? rel : rel) + 0.05) / every) + 1) * every, kind: "left", own: false };
    };

    const build = (end: number | null) => {
      const segs: Seg[] = [{ x: start, kind: "left", stop: 0, w: 0, solid: 0, from: i }];
      let lastBreak = -1;
      let any = false;
      let spaceW = 0;
      let spaceN = 0;
      let solidAt = start;
      const justify = props.align === "justify";
      for (let j = i; j < (end ?? toks.length); j++) {
        const t = toks[j];
        const s = segs.at(-1)!;
        if (t.t === "float") continue;
        if (t.t === "break") return { segs, end: j + 1, hard: t.kind!, broke: true };
        if (t.t === "tab") {
          const x = begin(s, s.w) + s.w;
          const n = next(x);
          if (end === null && !n.own && n.at > limit + EPS) {
            if (any && x > start + 1) {
              return { segs, end: j, wrapTab: true };
            }
          }
          const at = n.own ? n.at : Math.min(n.at, Math.max(limit, x));
          segs.push({ x: n.kind === "left" ? at : x, kind: n.kind, stop: n.at, w: 0, solid: 0, from: j + 1, ...(n.leader && { leader: { ch: n.leader, from: x, tok: t } }) });
          if (n.own && n.at > limit) limit = n.at;
          spaceW = 0;
          spaceN = 0;
          if (any) lastBreak = j + 1;
          continue;
        }
        if (t.t === "space") {
          s.w += t.w;
          spaceW += t.w;
          spaceN += t.text.length;
          solidAt = begin(s) + s.solid;
          if (any) lastBreak = j + 1;
          continue;
        }
        const w = s.w + t.w;
        const over = begin(s, w) + w - limit;
        // Word 2013 and later squeeze the spaces of a justified line when that changes them clearly less than stretching would.
        const [most, better] = SQUEEZE[t.look.font] ?? SQUEEZE.other;
        const squeezed = justify && this.doc.mode >= 15 && spaceN > 1 && over <= spaceW * most && (over / spaceN) * better <= (limit - solidAt) / (spaceN - 1);
        if (end === null && !t.label && over > EPS && !squeezed) {
          if (lastBreak > i) return { segs, end: lastBreak, cut: true };
          if (t.t === "picture" || [...t.text].length < 2) {
            if (any) return { segs, end: j, cut: true };
          } else {
            // A word longer than the line is cut between letters.
            const cs = [...t.text];
            let k = 0;
            let used = 0;
            while (k < cs.length - 1) {
              const cw = (this.fonts.width(cs[k], t.look, t.size) + (t.props.spacing ?? 0)) * (t.props.stretch ?? 1);
              if (begin(s, s.w + used + cw) + s.w + used + cw > limit + EPS) break;
              used += cw;
              k++;
            }
            if (!k && any) return { segs, end: j, cut: true };
            k = Math.max(1, k);
            const cutTo = (a: string[]): Tok => ({ ...t, text: a.join(""), w: (this.fonts.width(a.join(""), t.look, t.size) + a.length * (t.props.spacing ?? 0)) * (t.props.stretch ?? 1) });
            toks.splice(j, 1, { ...cutTo(cs.slice(0, k)), brk: true }, { ...cutTo(cs.slice(k)), brk: t.brk });
            return { segs, end: j + 1, cut: true };
          }
        }
        if (s.kind === "decimal" && s.point === undefined && /[.,]\d*\D*$/.test(t.text)) s.point = s.w + this.fonts.width(t.text.slice(0, t.text.search(/[.,]\d*\D*$/)), t.look, t.size);
        s.w = w;
        s.solid = w;
        any = true;
        if (t.brk) lastBreak = j + 1;
      }
      return { segs, end: end ?? toks.length };
    };
    const found = build(null);
    const done = found.end === toks.length && !("cut" in found) ? found : "cut" in found ? { ...build(found.end), end: found.end } : found;
    return { segs: done.segs.map((s) => ({ ...s, at: begin(s) })), end: found.end, hard: "hard" in found ? found.hard : undefined, last: found.end >= toks.length && !("cut" in found), start, limit };
  }

  /** One paragraph as lines. */
  private para(p: Para, width: number, o: { prev?: Block; next?: Block; from?: number; room?: Room; y?: number; inCell?: boolean } = {}): Strip[] {
    const toks = this.tokensOf(p);
    const { props } = p;
    const out: Strip[] = [];
    const near = (b?: Block): b is Para => b?.t === "p" && b.props.style === props.style;
    const joined = (b?: Block): b is Para => b?.t === "p" && !!(props.borders || props.back) && sameEdges(b.props.borders, props.borders) && b.props.left === props.left && b.props.right === props.right;
    // Automatic room is a line of 14 points, but none at the start or end of a cell, or between items of a list.
    const listed = (b?: Block) => b?.t === "p" && !!b.props.num && !!props.num;
    const spaceBefore = props.contextual && near(o.prev) ? 0 : props.autoBefore ? (!o.prev || listed(o.prev) ? 0 : 14) : props.before;
    const spaceAfter = props.contextual && near(o.next) ? 0 : props.autoAfter ? ((!o.next && o.inCell) || listed(o.next) ? 0 : 14) : props.after;
    const boxed = props.borders;
    const top = edgeOn(boxed?.top);
    const bottom = edgeOn(boxed?.bottom);
    const middle = edgeOn(boxed?.between);
    const upOpen = joined(o.prev);
    const downOpen = joined(o.next);
    if (p.mark.hidden && !p.label && toks.every((t) => t.t === "space")) return [];
    const mark = sizeOf(this.fonts, p.mark);
    let i = o.from ?? 0;
    let y = o.y ?? 0;
    let guard = 0;
    const text = p.items.map((t) => (t.t === "text" ? t.text : "")).join("");
    do {
      const first = i === 0;
      let area = { x0: 0, x1: width, y };
      const probe = Math.max(4, (mark.up + mark.down) * 0.9);
      if (o.room) area = o.room(y, probe);
      const l = this.line(toks, i, p, area.x0, area.x1, first);
      const mine = toks.slice(i, l.end);
      const lastLine = l.end >= toks.length;
      // The height: the tallest thing in the line, and the paragraph mark at the end.
      let up = 0;
      let down = 0;
      let gap = 0;
      let pic = 0;
      let seen = false;
      for (const t of mine) {
        if (t.t === "float" || (t.t === "word" && !t.text)) continue;
        if (t.t === "picture") {
          pic = Math.max(pic, t.up);
          continue;
        }
        up = Math.max(up, t.up);
        down = Math.max(down, t.down);
        gap = Math.max(gap, t.gap);
        seen = true;
      }
      if (!seen && !pic) {
        up = Math.max(up, mark.up);
        down = Math.max(down, mark.down);
        gap = Math.max(gap, mark.gap);
      }
      const { rule, value } = props.line;
      let h: number;
      let base: number;
      const tall = Math.max(up, pic);
      if (rule === "exact") {
        h = value;
        base = h - (h * down) / (up + down || 1);
        base = (h - up - down) * 0.8 + up;
      } else {
        const natural = tall + down + gap;
        h = rule === "atLeast" ? Math.max(value, natural) : (up + down + gap) * value + Math.max(0, tall - up);
        base = rule === "atLeast" ? h - down : value < 1 ? (up + gap) * value + Math.max(0, tall - up) : tall + gap * value;
      }
      // Where each word goes.
      const ops: Op[] = [];
      const backs: Op[] = [];
      const spanEnd = l.segs.at(-1)!;
      const slack = l.limit - (spanEnd.at + spanEnd.solid);
      const onlyLeft = l.segs.every((s) => s.kind === "left");
      let move = 0;
      let wide = 0;
      const hardEnd = lastLine || l.hard;
      const align = props.rtl ? ({ left: "right", right: "left", center: "center", justify: "justify" } as const)[props.align] : props.align;
      const lastSeg = mine.slice(spanEnd.from - i);
      while (lastSeg.length && (lastSeg.at(-1)!.t === "space" || lastSeg.at(-1)!.t === "break" || lastSeg.at(-1)!.t === "float")) lastSeg.pop();
      const spaces = lastSeg.reduce((a, t) => a + (t.t === "space" ? t.text.length : 0), 0);
      if (align === "justify" && spaces && (slack < 0 || !hardEnd)) wide = slack / spaces;
      else if (align === "justify" && hardEnd && props.rtl) move = slack;
      else if (onlyLeft || l.segs.length === 1) {
        if (align === "right") move = slack;
        else if (align === "center") move = slack / 2;
      }
      const notes: string[] = [];
      const floats: Drawing[] = [];
      const lineTop = 0;
      l.segs.forEach((s, si) => {
        const from = s.from;
        const to = si + 1 < l.segs.length ? l.segs[si + 1].from - 1 : l.end;
        const lastOne = si === l.segs.length - 1;
        // A move for the whole line leaves the list number where the line starts.
        let x = s.at + move;
        let words = toks.slice(from, to);
        while (lastOne && !lastLine && words.length && words.at(-1)!.t === "space") words = words.slice(0, -1);
        if (hasRtl(words) || props.rtl) words = visualOrder(words, !!props.rtl);
        if (s.leader) {
          const w = this.fonts.width({ dot: ".", hyphen: "-", underscore: "_" }[s.leader.ch], s.leader.tok.look, s.leader.tok.size);
          const a = s.leader.from + move + (s.leader.ch === "underscore" ? 0 : w);
          const n = Math.floor((x - a - (s.leader.ch === "underscore" ? 0 : w * 0.5)) / w);
          if (n > 0) ops.push({ k: "text", x: x - n * w - (s.leader.ch === "underscore" ? 0 : w * 0.3), y: base, text: { dot: ".", hyphen: "-", underscore: "_" }[s.leader.ch].repeat(n), look: s.leader.tok.look, size: s.leader.tok.size, w: n * w, color: s.leader.tok.props.color });
        }
        if (s.leader === undefined && si > 0 && toks[from - 1]?.t === "tab" && toks[from - 1].props.underline && !toks[from - 1].label) this.under(ops, toks[from - 1], l.segs[si - 1].at + l.segs[si - 1].w + move, x, base);
        for (const t of words) {
          if (t.note?.kind === "foot") notes.push(t.note.id);
          if (t.t === "float") {
            floats.push(t.drawing!);
            continue;
          }
          if (t.t === "break") continue;
          const ww = lastOne ? wide : 0;
          const w = t.w + (t.t === "space" ? t.text.length * ww : 0);
          const at = t.label && t.label !== "left" ? x - (t.label === "right" ? t.w : t.w / 2) : x;
          const { props: q } = t;
          if (q.back && w) backs.push({ k: "rect", x: at, y: base - Math.max(up, t.up), w, h: Math.max(up, t.up) + Math.max(down, t.down), color: q.back });
          if (t.t === "picture") ops.push(...this.drawing(t.drawing!, at, base - t.raise - t.drawing!.h));
          else if (t.text) {
            const last = ops.at(-1);
            const yy = base - t.raise;
            // Words in one look go together, so the text can be picked and searched.
            if (last?.k === "text" && last.look.font === t.look.font && last.look.bold === t.look.bold && last.look.italic === t.look.italic && last.size === t.size && last.color === q.color && Math.abs(last.y - yy) < 0.01 && (last.wide ?? 0) === ww && (last.spacing ?? 0) === (q.spacing ?? 0) && Math.abs(last.x + last.w + spacesIn(last.text) * ww - at) < 0.02) {
              last.text += t.text;
              last.w += t.w;
            } else ops.push({ k: "text", x: at, y: yy, text: t.text, look: t.look, size: t.size, w: t.w, ...(ww && { wide: ww }), ...(q.spacing && { spacing: q.spacing }), color: q.color });
          }
          if (q.underline || q.strike) this.under(ops, t, at, at + w, base);
          if (t.link) {
            const last = ops.findLast((op) => op.k === "link");
            const box = { x: at, y: base - t.up, w, h: t.up + t.down };
            if (last?.k === "link" && last.to === t.link && Math.abs(last.x + last.w - at) < 0.5) last.w += w;
            else ops.push({ k: "link", ...box, to: t.link });
          }
          if (!(t.label && t.label !== "left")) x += w;
        }
      });
      const all: Op[] = [];
      let addTop = 0;
      let addBottom = 0;
      if (boxed || props.back) {
        const L = edgeOn(boxed?.left);
        const R = edgeOn(boxed?.right);
        const bx = area.x0 + props.left + Math.min(0, props.first) - (L ? (L.space ?? 0) + L.w / 2 : 0);
        const bw = area.x1 - props.right + (R ? (R.space ?? 0) + R.w / 2 : 0) - bx;
        const upper = first && (!upOpen ? top : middle);
        const lower = lastLine && !downOpen ? bottom : undefined;
        if (upper) addTop = (upper.space ?? 0) + upper.w;
        if (lower) addBottom = (lower.space ?? 0) + lower.w;
        const reach = first && upOpen ? Math.max(spaceBefore, (o.prev as Para).props.contextual ? 0 : (o.prev as Para).props.after) : 0;
        const full = h + addTop + addBottom;
        if (props.back) all.push({ k: "rect", x: bx, y: -reach, w: bw, h: full + reach, color: props.back });
        if (upper) all.push(...rule2(upper, bx, upper.w / 2, bw, 0));
        if (lower) all.push(...rule2(lower, bx, full - lower.w / 2, bw, 0));
        if (L) all.push(...rule2(L, bx, -reach, 0, full + reach));
        if (R) all.push(...rule2(R, bx + bw, -reach, 0, full + reach));
      }
      if (first) for (const m of p.marks ?? []) all.push({ k: "mark", x: 0, y: 0, name: m });
      if (first && props.outline && text.trim()) all.push({ k: "heading", x: 0, y: 0, level: props.outline, text: [p.label?.text, text.trim()].filter(Boolean).join(" ") });
      all.push(...shift(backs, 0, addTop + lineTop), ...shift(ops, 0, addTop + lineTop));
      const s: Strip = {
        before: first ? spaceBefore : 0,
        ...(area.y > y && { push: area.y - y }),
        after: lastLine ? spaceAfter : 0,
        h: h + addTop + addBottom,
        ops: all,
        ...(this.doc.addSpace && { sum: true }),
        at: i,
        ...(rule === "auto" && value > 1 && !toks.length && !addBottom && { hang: Math.max(0, h - base - down) }),
        ...(first && { first: true }),
        ...(l.hard && l.hard !== "line" && { hard: l.hard }),
        ...(first && props.pageBreakBefore && !o.inCell && { fresh: true }),
        ...(notes.length && { notes }),
        ...(floats.length && { floats }),
      };
      out.push(s);
      y = area.y + (first ? spaceBefore : 0) + s.h;
      i = l.end;
      // After a page break at the very end nothing is left to put on the next page.
      if (l.hard === "line" && i >= toks.length) {
        out.push({ before: 0, after: spaceAfter, h: (mark.up + mark.down + mark.gap) * (rule === "auto" ? value : 1), ops: [], at: i });
        s.after = 0;
      }
    } while (i < toks.length && guard++ < 20000);
    const n = out.length;
    if (props.keepLines) for (const s of out.slice(0, -1)) s.glue = true;
    else if (props.widow && n > 1) {
      if (!o.from) out[0].glue = true;
      out[n - 2].glue = true;
    }
    for (const s of out) if (s.hard) s.glue = false;
    if (props.keepNext && !out[n - 1].hard) out[n - 1].glue = true;
    return out;
  }

  /** Lines under, over and through words. */
  private under(ops: Op[], t: Tok, x0: number, x1: number, base: number) {
    const color = t.props.color ?? "000000";
    const th = Math.max(0.4, t.size * 0.05);
    const add = (y: number, w = th, style?: "dotted" | "dash" | "wave") => {
      const last = ops.findLast((o) => o.k === "line" && Math.abs(o.y - y) < 0.01 && Math.abs(o.x + o.dx - x0) < 0.05 && o.color === color && o.style === style && Math.abs(o.w - w) < 0.01);
      if (last?.k === "line") last.dx = x1 - last.x;
      else ops.push({ k: "line", x: x0, y, dx: x1 - x0, dy: 0, w, color, ...(style && { style }) });
    };
    const y = base - (t.props.vert ? 0 : t.raise) + t.size * 0.11;
    const u = t.props.underline;
    if (u === "double") { add(y - th * 0.6, th * 0.7); add(y + th * 1.2, th * 0.7); }
    else if (u) add(y, u === "thick" ? th * 2 : th, u === "single" || u === "thick" ? undefined : u === "dash" ? "dash" : u === "wave" ? "wave" : "dotted");
    const m = base - t.raise - t.size * 0.27;
    if (t.props.strike === "double") { add(m - th, th * 0.7); add(m + th, th * 0.7); }
    else if (t.props.strike) add(m);
  }

  // ---- Pictures, shapes and tables ---------------------------------------------------------------------------

  private drawing(d: Drawing, x: number, y: number): Op[] {
    const out: Op[] = [];
    for (const p of d.parts) {
      const ops: Op[] = [];
      if (p.picture) ops.push({ k: "picture", x: 0, y: 0, w: p.w, h: p.h, ref: p.picture.ref, ...(p.picture.crop && { crop: p.picture.crop }), ...(d.alt && { alt: d.alt }) });
      if (p.shape) {
        let h = p.h;
        const t = p.shape.text;
        if (t) {
          const [it, ir, ib, il] = t.inset.map((v, i) => v + (t.box?.[i] ?? 0) * (i % 2 ? p.w : p.h));
          const strips = this.flow(t.blocks, Math.max(8, p.w - il - ir), { inCell: true });
          const need = total(strips);
          if (t.grow && !p.turn) {
            h = need + it + ib;
            if (d.parts.length === 1) d.h = h;
          }
          const free = h - it - ib - need;
          ops.push({ k: "shape", x: 0, y: 0, w: p.w, h, shape: p.shape });
          ops.push(...shift(stack(strips), il, it + (t.anchor === "center" ? Math.max(0, free / 2) : t.anchor === "bottom" ? Math.max(0, free) : 0)));
        } else ops.push({ k: "shape", x: 0, y: 0, w: p.w, h, shape: p.shape });
      }
      if (p.parts) ops.push(...this.drawing({ ...d, parts: p.parts }, 0, 0));
      if (p.turn) out.push({ k: "group", x: x + p.x, y: y + p.y, w: p.w, h: p.h, turn: p.turn, ops });
      else out.push(...shift(ops, x + p.x, y + p.y));
    }
    return out;
  }

  /** Blocks stacked in one width, for cells, text boxes, headers and notes. */
  flow(blocks: Block[], width: number, o: { inCell?: boolean } = {}): Strip[] {
    const out: Strip[] = [];
    blocks.forEach((b, i) => {
      const was = blocks[i - 1];
      // The empty line that must follow a table at the end of a cell takes no room.
      if (o.inCell && b.t === "p" && !b.items.length && !b.label && i === blocks.length - 1 && was?.t === "table" && !was.place) return;
      if (b.t === "table" && b.place) out.push({ before: 0, after: 0, h: 0, ops: [], glue: true, floats: [this.placed(b, width)] });
      else out.push(...this.block(blocks, i, width, o));
    });
    // Pictures on the page that belong to these lines are drawn with them.
    for (const s of out)
      if (s.floats) {
        for (const d of s.floats) {
          const pl = d.place!;
          const x = pl.h.align === "right" ? width - d.w : pl.h.align === "center" ? (width - d.w) / 2 : (pl.h.at ?? 0);
          const y = pl.v.from === "paragraph" || pl.v.from === "line" ? (pl.v.at ?? 0) : 0;
          const own = (d as Drawing & { ops?: Op[] }).ops;
          const ops = own ? shift(own, x, y) : this.drawing(d, x, y);
          if (pl.behind) s.ops.unshift(...ops);
          else s.ops.push(...ops);
        }
        s.floats = undefined;
      }
    return out;
  }

  private block(blocks: Block[], i: number, width: number, o: { inCell?: boolean }): Strip[] {
    const b = blocks[i];
    return b.t === "p" ? this.para(b, width, { prev: blocks[i - 1], next: blocks[i + 1], inCell: o.inCell }) : this.table(b, width, !!o.inCell);
  }

  /** The narrowest and widest a cell's content can be. */
  private extent(blocks: Block[]): [number, number] {
    let lo = 0;
    let hi = 0;
    for (const b of blocks) {
      if (b.t === "table") {
        const g = b.grid.reduce((a, x) => a + x, 0);
        lo = Math.max(lo, g);
        hi = Math.max(hi, g);
        continue;
      }
      let line = b.props.left + b.props.right + Math.max(0, b.props.first);
      const side = line;
      let word = 0;
      for (const t of this.tokensOf(b)) {
        if (t.t === "break") { hi = Math.max(hi, line); line = side; word = 0; continue; }
        if (t.t === "tab") { line += 18; word = 0; continue; }
        line += t.w;
        word = t.t === "space" ? 0 : word + t.w;
        lo = Math.max(lo, word + side);
        if (t.brk) word = 0;
      }
      hi = Math.max(hi, line);
    }
    return [lo, hi];
  }

  private widths(t: Table, width: number): number[] {
    const sum = t.grid.reduce((a, x) => a + x, 0);
    let g = t.grid;
    const poor = !sum || (t.frame && t.grid[0] < 1) || t.grid.some((x) => x < 6) && sum < width * 0.4;
    if (poor) {
      const lo = t.grid.map(() => 0);
      const hi = t.grid.map(() => 0);
      for (const r of t.rows) {
        let c = r.skip;
        for (const cell of r.cells) {
          if (cell.span === 1) {
            const [a, b] = this.extent(cell.blocks);
            const pad = cell.pad[1] + cell.pad[3];
            lo[c] = Math.max(lo[c], a + pad);
            hi[c] = Math.max(hi[c], b + pad);
          }
          c += cell.span;
        }
      }
      const target = t.pct ? width * t.pct : width;
      const wide = hi.reduce((a, x) => a + x, 0);
      const slim = lo.reduce((a, x) => a + x, 0);
      if (wide <= target && !t.pct) g = hi;
      else if (wide <= target) g = hi.map((x) => (x * target) / (wide || 1));
      else if (slim >= target) g = lo.map((x) => (x * target) / slim);
      else g = lo.map((x, i) => x + ((hi[i] - x) * (target - slim)) / (wide - slim || 1));
    } else if (t.pct && Math.abs(sum - width * t.pct) > width * 0.03) g = t.grid.map((x) => (x * width * t.pct!) / sum);
    return g;
  }

  private table(t: Table, width: number, inCell: boolean): Strip[] {
    const grid = this.widths(t, width);
    const xs = [0];
    for (const g of grid) xs.push(xs.at(-1)! + g);
    const full = xs.at(-1)!;
    const left = t.align === "center" ? (width - full) / 2 : t.align === "right" ? width - full : t.indent - (this.doc.mode >= 15 ? 0 : t.pad);
    const n = t.rows.length;
    interface Slot { cell: Cell; x: number; w: number; c0: number; c1: number }
    const rows = t.rows.map((r) => {
      let c = r.skip;
      return r.cells.map((cell): Slot => {
        const c0 = Math.min(c, grid.length);
        c += cell.span;
        const c1 = Math.min(c, grid.length);
        return { cell, x: left + xs[c0], w: xs[c1] - xs[c0], c0, c1 };
      });
    });
    const owner = (r: number, s: Slot) => {
      for (let k = r; k >= 0; k--) {
        const o = rows[k].find((x) => x.c0 === s.c0);
        if (o && o.cell.rows > 0) return o.cell;
      }
      return s.cell;
    };
    const heavier = (a?: Edge, b?: Edge) => { const x = edgeOn(a); const y = edgeOn(b); return !x ? y : !y ? x : y.w > x.w ? y : x; };
    const topOf = (r: number, s: Slot): Edge | undefined => {
      if (s.cell.rows === 0) return undefined;
      const up = r > 0 ? rows[r - 1].filter((u) => u.c0 < s.c1 && u.c1 > s.c0).map((u) => owner(r - 1, u).borders.bottom).reduce<Edge | undefined>(heavier, undefined) : undefined;
      return heavier(s.cell.borders.top, up);
    };
    const bottomOf = (r: number, s: Slot): Edge | undefined => {
      const o = owner(r, s);
      const below = r + 1 < n ? rows[r + 1].filter((u) => u.c0 < s.c1 && u.c1 > s.c0) : [];
      if (below.length && below.every((u) => u.cell.rows === 0)) return undefined;
      return heavier(o.borders.bottom, below.map((u) => u.cell.borders.top).reduce<Edge | undefined>(heavier, undefined));
    };
    const lineLow = rows.map((r) => Math.max(0, ...r.map((s) => edgeOn(s.cell.borders.bottom)?.w ?? 0)));
    const lineTop = rows.map((r, i) => Math.max(0, ...r.map((s) => (t.spacing ? edgeOn(s.cell.borders.top) : topOf(i, s))?.w ?? 0)));
    // What stands in each cell.
    const inside = (s: Slot) => Math.max(4, s.w - s.cell.pad[1] - s.cell.pad[3] - (t.spacing ?? 0) * 2);
    const contents: Strip[][][] = rows.map((r) => r.map((s) => (s.cell.rows === 0 || s.cell.turn ? [] : this.flow(s.cell.blocks, inside(s), { inCell: true }))));
    const heights = rows.map((r, i) => {
      const rule = t.rows[i].height;
      if (rule?.rule === "exact") return rule.value;
      let h = 0;
      r.forEach((s, k) => {
        if (s.cell.rows === 1) h = Math.max(h, s.cell.turn ? 0 : total(contents[i][k]) + s.cell.pad[0] + s.cell.pad[2]);
      });
      if (!r.some((s) => s.cell.rows === 1)) h = Math.max(h, 0);
      h += lineTop[i] + (t.spacing ? t.spacing * 2 + lineLow[i] : 0);
      return Math.max(h, rule ? rule.value + Math.max(0, ...r.map((s) => s.cell.pad[0] + s.cell.pad[2])) : 0);
    });
    const spanH = (r: number, k: number) => heights.slice(r, r + k).reduce((a, x) => a + x, 0);
    rows.forEach((r, i) =>
      r.forEach((s, k) => {
        if (s.cell.rows <= 1 || s.cell.turn) return;
        const need = total(contents[i][k]) + s.cell.pad[0] + s.cell.pad[2] + lineTop[i] - spanH(i, s.cell.rows);
        const last = Math.min(n - 1, i + s.cell.rows - 1);
        if (need > 0 && t.rows[last].height?.rule !== "exact") heights[last] += need;
      }),
    );
    // Text that runs up or down is as wide as its row is high.
    const turned: { r: number; k: number; op: Op }[] = [];
    rows.forEach((r, i) =>
      r.forEach((s, k) => {
        if (!s.cell.turn || !s.cell.rows) return;
        const room = spanH(i, s.cell.rows);
        const pad = s.cell.pad;
        const wants = room - pad[0] - pad[2] < 24 ? Math.max(...this.extent(s.cell.blocks).slice(1)) + 2 : room - pad[0] - pad[2];
        if (wants > room) heights[Math.min(n - 1, i + s.cell.rows - 1)] += wants + pad[0] + pad[2] - room;
        const H = spanH(i, s.cell.rows);
        const strips = this.flow(s.cell.blocks, H - pad[0] - pad[2], { inCell: true });
        const need = total(strips);
        const free = s.w - need;
        const off = s.cell.valign === "center" ? free / 2 : s.cell.valign === "bottom" ? free - pad[3] : pad[1];
        const w = H - pad[0] - pad[2];
        // Turned round the middle of a box as wide as the text, then put in the cell.
        const cx = s.x + s.w / 2;
        const cy = H / 2;
        turned.push({ r: i, k, op: { k: "group", x: cx - w / 2, y: cy - s.w / 2, w, h: s.w, turn: s.cell.turn === "up" ? 270 : 90, ops: shift(stack(strips), 0, Math.max(0, off)) } });
      }),
    );
    const plain = contents.map((r) => r.slice());
    // Text in the middle or at the bottom moves down. Tall cells share their lines over their rows.
    rows.forEach((r, i) =>
      r.forEach((s, k) => {
        if (!s.cell.rows || s.cell.turn || !contents[i][k].length) return;
        const H = spanH(i, s.cell.rows);
        const free = H - lineTop[i] - s.cell.pad[0] - s.cell.pad[2] - total(contents[i][k]);
        const off = s.cell.valign === "center" ? free / 2 : s.cell.valign === "bottom" ? free : 0;
        if (off > 0.01) contents[i][k] = contents[i][k].map((x, q) => (q ? x : { ...x, before: x.before + off }));
        if (s.cell.rows > 1) {
          const list = contents[i][k];
          contents[i][k] = [];
          let y = lineTop[i] + s.cell.pad[0];
          let row = i;
          let rowTop = 0;
          let was: Strip | undefined;
          for (const x of list) {
            y += between(was, x) - (was?.after ?? 0);
            was = x;
            while (row < i + s.cell.rows - 1 && row < n - 1 && y >= rowTop + heights[row] - 1) rowTop += heights[row++];
            const kk = row === i ? k : rows[row].findIndex((u) => u.c0 === s.c0);
            const to = kk < 0 ? contents[i][k] : contents[row][kk];
            const sofar = to.length ? total(to) + (row === i ? lineTop[i] + s.cell.pad[0] : lineTop[row] + rows[row][Math.max(0, kk)].cell.pad[0]) : row === i ? lineTop[i] + s.cell.pad[0] : lineTop[row] + (kk < 0 ? 0 : rows[row][kk].cell.pad[0]);
            to.push({ ...x, sum: true, before: y - rowTop - sofar });
            y += x.h + x.after;
          }
        }
      }),
    );

    const sp = t.spacing ?? 0;
    const make = (r: number, cells: Strip[][], h: number, cut: { top?: boolean; bottom?: boolean }, raw = cells): Strip => {
      const backs: Op[] = [];
      const ops: Op[] = [];
      const lines: Op[] = [];
      const notes: string[] = [];
      rows[r].forEach((s, k) => {
        const o = owner(r, s);
        if (o.back) backs.push({ k: "rect", x: s.x, y: 0, w: s.w, h, color: o.back });
        const y0 = lineTop[r] + s.cell.pad[0] + sp;
        const room = t.rows[r].height?.rule === "exact" && !cut.top ? h : Infinity;
        ops.push(...shift(stack(cells[k], room), s.x + s.cell.pad[3] + sp, y0));
        for (const x of cells[k]) if (x.notes) notes.push(...x.notes);
        if (sp) {
          // Every cell has lines of its own.
          const e = o.borders;
          const [x, y, w, hh] = [s.x + sp, sp, s.w - sp * 2, h - sp * 2];
          const back = backs.at(-1);
          if (o.back && back?.k === "rect") Object.assign(back, { x, y, w, h: hh });
          if (edgeOn(e.top)) lines.push(...rule2(e.top!, x, y, w, 0));
          if (edgeOn(e.bottom)) lines.push(...rule2(e.bottom!, x, y + hh, w, 0));
          if (edgeOn(e.left)) lines.push(...rule2(e.left!, x, y, 0, hh));
          if (edgeOn(e.right)) lines.push(...rule2(e.right!, x + w, y, 0, hh));
          return;
        }
        const T = cut.top ? undefined : topOf(r, s);
        const B = cut.bottom ? undefined : bottomOf(r, s);
        const L = heavier(o.borders.left, k ? owner(r, rows[r][k - 1]).borders.right : undefined);
        const R = edgeOn(k + 1 < rows[r].length ? undefined : o.borders.right);
        if (T) lines.push(...rule2(T, s.x, T.w / 2, s.w, 0, true));
        if (B) lines.push(...rule2(B, s.x, h + B.w / 2, s.w, 0, true));
        if (L) lines.push(...rule2(L, s.x, 0, 0, h));
        if (R) lines.push(...rule2(R, s.x + s.w, 0, 0, h));
        if (!cut.top) for (const x of turned) if (x.r === r && x.k === k) ops.push(x.op);
      });
      const lastEdge = r === n - 1 && !cut.bottom ? Math.max(0, ...rows[r].map((s) => bottomOf(r, s)?.w ?? 0)) : 0;
      const strip: Strip = { before: 0, after: lastEdge, h, ops: [...backs, ...ops, ...lines], ...(notes.length && { notes }) };
      const fixed = t.rows[r].height?.rule === "exact";
      if (t.rows[r].whole || fixed) strip.whole = true;
      if (!fixed)
        strip.split = (room, force) => {
          const a: Strip[][] = [];
          const b: Strip[][] = [];
          let some = false;
          for (let k = 0; k < rows[r].length; k++) {
            const s = rows[r][k];
            const list = raw[k];
            const got = take(list, room - lineTop[r] - s.cell.pad[0] - s.cell.pad[2] - sp * 2, force);
            if (!force && list.length && !got[0].length && list.some((x) => x.ops.length)) return null;
            if (got[0].length) some = true;
            a.push(got[0]);
            b.push(got[1]);
          }
          if (!some || b.every((x) => !x.length)) return null;
          const need = (c: Strip[][]) => Math.max(...rows[r].map((s, k) => total(c[k]) + s.cell.pad[0] + s.cell.pad[2])) + lineTop[r] + sp * 2 + (sp ? lineLow[r] : 0);
          const ha = Math.min(room, Math.max(need(a), h > room ? room : 0));
          const hb = Math.max(need(b), Math.min(h - ha, (t.rows[r].height?.value ?? 0) - ha));
          return [make(r, a, ha, { ...cut, bottom: cut.bottom }), make(r, b, hb, { ...cut })];
        };
      return strip;
    };
    const strips = rows.map((_, r) => make(r, contents[r], heights[r], {}, rows[r].map((s, k) => (s.cell.rows > 1 ? contents[r][k] : plain[r][k]))));
    // Rows that must stay with the next one: headings above their row, and "keep with next" in the first cell.
    let heads = 0;
    while (heads < n && t.rows[heads].header) heads++;
    if (heads === n) heads = 0;
    const repeat = heads ? strips.slice(0, heads) : undefined;
    strips.forEach((s, r) => {
      const firstPara = t.rows[r].cells.find((c) => c.rows && c.blocks.length)?.blocks[0];
      if (r < n - 1 && firstPara?.t === "p" && firstPara.props.keepNext) s.glue = true;
      if (r < heads) s.glue = true;
      else if (repeat && !inCell) s.repeat = repeat;
    });
    return strips;
  }

  // ---- Pages -------------------------------------------------------------------------------------------------

  private side(s: Section, i: "header" | "footer", first: boolean, odd: boolean): Block[] | undefined {
    if (s.titlePage && first) return s[i].first;
    if (this.doc.evenOdd && !odd) return s[i].even;
    return s[i].default;
  }

  private newPage(s: Section, si: number, first: boolean) {
    if (first && s.numbers.start !== undefined) this.number = s.numbers.start;
    else this.number++;
    const index = this.pages.length;
    const odd = this.number % 2 === 1;
    const number = formatNumber(this.number, s.numbers.format ?? "decimal");
    this.nowPage = number;
    const width = s.w - s.margin[1] - s.margin[3];
    const head = this.side(s, "header", first, odd);
    const foot = this.side(s, "footer", first, odd);
    const hh = head ? total(this.flow(head, width)) : 0;
    const fh = foot ? total(this.flow(foot, width)) : 0;
    const top = s.margin[0] < 0 ? -s.margin[0] : Math.max(s.margin[0], head ? s.headerAt + hh : 0);
    const low = s.margin[2] < 0 ? -s.margin[2] : Math.max(s.margin[2], foot ? s.footerAt + fh : 0);
    this.page = { w: s.w, h: s.h, ops: [], under: [], over: [], holes: [...(this.early.get(index) ?? [])], section: s, sectionIndex: si, number, top, bottom: Math.max(top + 24, s.h - low), notes: [], first, index, odd, ...(this.doc.back && { back: this.doc.back }) };
    this.pages.push(this.page);
    this.column = 0;
    this.y = this.colTop = this.lowest = top;
    this.colBottom = this.page.bottom;
    this.fresh = true;
    this.lastAfter = 0;
    if (this.carry.length) {
      const c = this.carry;
      this.carry = [];
      this.putNotes(c);
    }
  }

  private noteRoom(more: Strip[] = []) {
    const all = [...this.page.notes, ...more];
    return all.length ? total(all) + NOTE_LINE : 0;
  }

  private putNotes(strips: Strip[]) {
    for (let i = 0; i < strips.length; i++) {
      if (this.y > this.page.bottom - this.noteRoom([strips[i]]) + 1 && this.page.notes.length) {
        this.carry.push(...strips.slice(i));
        return;
      }
      this.page.notes.push(strips[i]);
    }
  }

  private noteStrips(ids: string[], width: number): Strip[] {
    return ids.flatMap((id) => this.flow(this.doc.footnotes.get(id) ?? [], width));
  }

  private nextColumn(s: Section, si: number) {
    this.lowest = Math.max(this.lowest, this.y);
    if (this.column + 1 < s.columns.length) {
      this.column++;
      this.y = this.colTop;
      this.fresh = true;
      this.lastAfter = 0;
    } else this.newPage(s, si, false);
  }

  run() {
    const { doc } = this;
    const groups: { s: Section; blocks: Block[] }[] = [];
    let cur: Block[] = [];
    for (const b of doc.body) {
      cur.push(b);
      if (b.t === "p" && b.section) {
        groups.push({ s: b.section, blocks: cur });
        cur = [];
      }
    }
    const ends = [...doc.endnotes.keys()];
    if (cur.length || !groups.length || ends.length) groups.push({ s: doc.last, blocks: cur });
    else groups.push({ s: doc.last, blocks: [] });
    groups.forEach((g, si) => {
      const pagesBefore = this.pages.length;
      if (!g.blocks.length && si && !ends.length && g.s.start === "continuous") return;
      const start = g.s.start;
      if (!si || start !== "continuous" || g.s.w !== this.page.w || g.s.h !== this.page.h) {
        if (si && start === "nextColumn" && this.column + 1 < g.s.columns.length) this.nextColumn(g.s, si);
        else {
          const odd = (g.s.numbers.start ?? this.number + 1) % 2 === 1;
          if (si && ((start === "oddPage" && !odd) || (start === "evenPage" && odd))) this.newPage(g.s, si, false);
          this.newPage(g.s, si, true);
          this.forced.push(this.pages.length - 1);
        }
      } else {
        // The next part starts below the lowest column.
        this.lowest = Math.max(this.lowest, this.y);
        this.y = this.colTop = this.lowest;
        this.column = 0;
        this.colBottom = this.page.bottom;
        this.page.section = { ...this.page.section, columns: g.s.columns };
      }
      this.section(g.s, si, g.blocks, groups[si + 1]?.s.start === "continuous" && !!groups[si + 1].blocks.length);
      this.sectionPages[si] = this.pages.length - pagesBefore || 1;
    });
    if (ends.length) {
      const s = doc.last;
      const w = s.columns[0].w;
      const strips = ends.flatMap((id) => this.flow(doc.endnotes.get(id) ?? [], w));
      if (strips.length) {
        const x = s.margin[3];
        const list: Strip[] = [{ before: 0, after: 0, h: NOTE_LINE, ops: [{ k: "line", x: 0, y: NOTE_LINE * 0.6, dx: Math.min(144, w), dy: 0, w: 0.5, color: "000000" }], glue: true }, ...strips];
        void x;
        this.pour(s, groups.length - 1, list);
      }
    }
    for (const s of this.pages) if (!s.notes.length && this.carry.length) break;
    while (this.carry.length) this.newPage(doc.last, groups.length - 1, false);
  }

  /** A table that stands on the page, as something the text goes round. */
  private placed(b: Table, width: number): Drawing & { ops: Op[] } {
    const strips = this.table({ ...b, place: undefined, indent: 0, align: "left" }, width, false);
    return { t: "drawing", w: this.widths(b, width).reduce((a, x) => a + x, 0), h: total(strips), parts: [], place: b.place, ops: stack(strips) };
  }

  private pour(s: Section, si: number, strips: Strip[]) {
    this.section(s, si, [], false, strips);
  }

  private colX(s: Section) {
    let x = s.margin[3];
    for (let i = 0; i < this.column; i++) x += s.columns[i].w + s.columns[i].gap;
    return x;
  }

  private section(s: Section, si: number, blocks: Block[], balance: boolean, ready: Strip[] = []) {
    const queue: Strip[] = [...ready];
    let bi = 0;
    const waiting: Drawing[] = [];
    const width = () => s.columns[Math.min(this.column, s.columns.length - 1)].w;
    const more = () => {
      if (bi >= blocks.length) return false;
      const i = bi++;
      const b = blocks[i];
      if (b.t === "table" && b.place) {
        const d = this.placed(b, width());
        const { w, h } = d;
        void w;
        if (h < this.page.bottom - this.page.top) {
          // It goes with the paragraph after it.
          waiting.push(d);
          if (blocks[i + 1]?.t !== "p") queue.push({ before: 0, after: 0, h: 0, ops: [], block: i, glue: true, floats: waiting.splice(0) });
          return true;
        }
        const strips = this.table({ ...b, place: undefined, indent: 0, align: "left" }, width(), false);
        const x = this.floatX(b.place, w, s, 0) - s.margin[3];
        const at = b.place.h.from === "column" && !b.place.h.align ? (b.place.h.at ?? 0) - (this.doc.mode >= 15 ? 0 : 0) : x;
        const down = b.place.v.from === "paragraph" ? (b.place.v.at ?? 0) : 0;
        strips.forEach((r, k) => queue.push({ ...move(r, at - (this.doc.mode >= 15 ? 0 : -b.pad), i), ...(!k && down && { before: down, sum: true }) }));
        return true;
      }
      const strips = this.block(blocks, i, width(), {});
      if (!strips.length && b.t === "p" && b.props.pageBreakBefore) this.pendingBreak = false;
      if (waiting.length && strips[0]) strips[0].floats = [...waiting.splice(0), ...(strips[0].floats ?? [])];
      for (const x of strips) queue.push({ ...x, block: i });
      return true;
    };
    const balanced = { done: false };
    let guard = 0;
    while (guard++ < 200000) {
      while (!queue.length && more());
      if (!queue.length) break;
      let head = queue[0];
      if (head.fresh && !(this.fresh && this.y <= this.colTop + EPS)) {
        this.lowest = Math.max(this.lowest, this.y);
        this.newPage(s, si, false);
      }
      if (head.fresh) this.forced.push(this.pages.length - 1);
      if (head.fresh) head = queue[0] = { ...head, fresh: false, before: head.before };
      // Columns of one length, when more text follows below them.
      if (balance && s.columns.length > 1 && this.fresh && this.column === 0 && !balanced.done) {
        while (more());
        const room = this.page.bottom - this.colTop;
        const fits = (H: number) => {
          let i = 0;
          for (let c = 0; c < s.columns.length; c++) i = fill(queue, i, H);
          return i >= queue.length;
        };
        if (!queue.some((q) => q.hard) && fits(room)) {
          let lo = 0;
          let hi = room;
          for (let k = 0; k < 24; k++) {
            const m = (lo + hi) / 2;
            if (fits(m)) hi = m;
            else lo = m;
          }
          this.colBottom = this.colTop + hi + 0.2;
          balanced.done = true;
        }
      }
      // Pictures beside the text: the lines go round them.
      const p = head.block !== undefined ? blocks[head.block] : undefined;
      if (p?.t === "p" && (head.first || head.at !== undefined)) {
        const mine = queue.filter((q) => q.block === head.block);
        const floats = head.first ? mine.flatMap((q) => q.floats ?? []) : [];
        if (floats.length) {
          // The picture goes with the start of its paragraph.
          const need = this.gapFor(head) + head.h;
          const tall = Math.max(0, ...floats.map((d) => ("ops" in d && d.place!.v.from === "paragraph" ? d.h + (d.place!.v.at ?? 0) : 0)));
          if (!this.fresh && this.y + Math.max(need, tall) > this.limit(head, width()) + EPS) {
            this.nextColumn(s, si);
            continue;
          }
          // A table that would cover text already on this page goes to the next one with its paragraph.
          if (!this.fresh && floats.some((d) => "ops" in d && this.covers(d, s))) {
            this.newPage(s, si, false);
            continue;
          }
          const paraTop = this.y + this.gapFor(head);
          for (const d of floats) this.float(d, s, "ops" in d ? this.y + (this.fresh ? 0 : this.lastAfter) : paraTop);
        }
        for (const q of mine) q.floats = undefined;
        const y0 = this.y + (this.fresh ? 0 : this.lastAfter);
        if (this.page.holes.some((h) => h.y1 > y0 && h.x0 < this.colX(s) + width() && h.x1 > this.colX(s))) {
          const x = this.colX(s);
          const room = this.roomAt(x, width());
          const again = this.para(p, width(), { prev: blocks[head.block! - 1], next: blocks[head.block! + 1], from: head.at, room, y: y0 + (head.first ? 0 : 0) });
          again.forEach((q) => ((q.block = head.block), (q.floats = undefined)));
          if (head.first && !p.props.pageBreakBefore) { /* same start */ }
          again[0].fresh = false;
          queue.splice(0, mine.length, ...again);
          head = queue[0];
          // Place what fits before the holes end or the page does. The rest is laid out again.
          const before = this.gapFor(head);
          if (this.y + before + head.h - (head.hang ?? 0) <= this.limit(head, width()) + EPS || this.fresh) {
            this.put(queue.shift()!, s, before, width());
            if (head.hard) this.hard(head.hard, s, si, queue.length > 0 || bi < blocks.length);
            continue;
          }
          // On the next page there may be nothing in the way.
          const rest = this.para(p, width(), { prev: blocks[head.block! - 1], next: blocks[head.block! + 1], from: head.at });
          rest.forEach((q) => ((q.block = head.block), (q.floats = undefined), (q.fresh = false)));
          queue.splice(0, queue.filter((q) => q.block === head.block).length, ...rest);
          this.nextColumn(s, si);
          continue;
        }
      } else if (head.floats) {
        for (const d of head.floats) this.float(d, s, this.y + this.lastAfter);
        queue.shift();
        continue;
      }
      // The strips that must stay together.
      let end = 0;
      for (;;) {
        if (end >= queue.length && !more()) { end = queue.length; break; }
        // What starts a new page can't stay with the text before it.
        if (end > 0 && queue[end]?.fresh) break;
        if (end < queue.length && !queue[end].glue) { end++; break; }
        end++;
        if (end > 400) break;
      }
      const group = queue.slice(0, end);
      let h = this.gapFor(head);
      const notes = this.noteStrips(group.flatMap((g) => g.notes ?? []).slice(0, 1), width()).slice(0, 1);
      group.forEach((g, i) => (h += g.h + (i ? between(group[i - 1], g) : 0)));
      const bottom = this.bottomFor(notes);
      if (this.y + h - (group.at(-1)!.hang ?? 0) <= bottom + EPS) {
        for (const g of group) {
          this.put(g, s, this.gapFor(g), width());
          queue.shift();
        }
        const last = group.at(-1)!;
        if (last.hard) this.hard(last.hard, s, si, queue.length > 0 || bi < blocks.length);
        continue;
      }
      const colH = this.page.bottom - this.page.top;
      const tooTall = h > colH;
      const room = bottom - this.y - this.gapFor(head);
      if (tooTall) {
        // A chain of "keep with next" longer than a page keeps nothing together, except each paragraph itself.
        const ends = group.filter((g, i) => g.glue && group[i + 1] && group[i + 1].block !== g.block);
        if (ends.length) {
          for (const g of ends) g.glue = false;
          continue;
        }
      }
      if (!this.fresh && !tooTall) {
        // A row of a table may go on in the next column.
        const cut = !head.whole && room > 4 ? head.split?.(room) : null;
        if (cut && !group.slice(0, -1).some((g) => g.glue && g !== head)) {
          this.put(cut[0], s, this.gapFor(head), width());
          queue.splice(0, 1, { ...cut[1], block: head.block, repeat: head.repeat, glue: head.glue });
        }
        this.nextColumn(s, si);
        this.again(queue);
        continue;
      }
      // Too tall to stay together, so it's placed one strip at a time.
      if (head.h - (head.hang ?? 0) <= room + EPS) {
        this.put(head, s, this.gapFor(head), width());
        queue.shift();
        if (head.hard) this.hard(head.hard, s, si, queue.length > 0 || bi < blocks.length);
        continue;
      }
      const cut = room > 4 ? (head.split?.(room) ?? (this.fresh ? head.split?.(room, true) : null)) : null;
      if (cut) {
        this.put(cut[0], s, this.gapFor(head), width());
        queue.splice(0, 1, { ...cut[1], block: head.block, repeat: head.repeat, glue: head.glue });
        this.nextColumn(s, si);
        this.again(queue);
        continue;
      }
      if (!this.fresh) {
        this.nextColumn(s, si);
        this.again(queue);
        continue;
      }
      this.put(head, s, this.gapFor(head), width());
      queue.shift();
    }
  }

  /** Heading rows of a table come back at the top of the next page. */
  private again(queue: Strip[]) {
    const r = queue[0]?.repeat;
    if (r) queue.unshift(...r.map((x) => ({ ...x, glue: true, notes: undefined })));
  }

  private hard(kind: "page" | "column", s: Section, si: number, more: boolean) {
    if (!more) {
      this.pendingBreak = true;
      return;
    }
    this.lowest = Math.max(this.lowest, this.y);
    if (kind === "column") this.nextColumn(s, si);
    else this.newPage(s, si, false);
  }
  private pendingBreak = false;
  /** After a break the file asks for, the room above the first line stays. */
  private kept = false;

  private keepsTop() {
    return this.kept || (this.pages.length === 1 && this.column === 0) || this.page.first;
  }

  private gapFor(x: Strip) {
    if (!this.fresh) return between(this.last, x);
    return (x.push ?? 0) + (this.keepsTop() ? x.before : 0);
  }

  private bottomFor(notes: Strip[]) {
    return Math.min(this.colBottom, this.page.bottom - this.noteRoom(notes));
  }

  private limit(x: Strip, width: number) {
    return this.bottomFor(x.notes ? this.noteStrips(x.notes.slice(0, 1), width).slice(0, 1) : []);
  }

  private put(x: Strip, s: Section, gap: number, width: number) {
    const y = this.y + gap;
    this.page.ops.push(...shift(x.ops, this.colX(s), y));
    this.y = y + x.h;
    this.lastAfter = x.after;
    this.last = x;
    this.fresh = false;
    this.kept = false;
    this.lowest = Math.max(this.lowest, this.y);
    if (x.notes) this.putNotes(this.noteStrips(x.notes, width));
  }

  private roomAt(x: number, w: number): Room {
    return (y, h) => {
      for (let k = 0; k < 60; k++) {
        const holes = this.page.holes.filter((o) => o.y0 < y + h - 0.5 && o.y1 > y + 0.5 && o.x0 < x + w && o.x1 > x);
        if (!holes.length) return { x0: 0, x1: w, y };
        let free: [number, number][] = [[x, x + w]];
        for (const o of holes) free = free.flatMap(([a, b]): [number, number][] => (o.across ? [] : o.x1 <= a || o.x0 >= b ? [[a, b]] : [[a, o.x0] as [number, number], [o.x1, b] as [number, number]].filter(([p, q]) => q > p)));
        const best = free.toSorted((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
        if (best && best[1] - best[0] >= 72) return { x0: best[0] - x, x1: best[1] - x, y };
        y = Math.min(...holes.map((o) => o.y1)) + 0.01;
      }
      return { x0: 0, x1: w, y };
    };
  }

  private floatX(p: NonNullable<Drawing["place"]>, w: number, s: Section, col: number) {
    const [a, b] = p.h.from === "page" ? [0, s.w] : p.h.from === "leftMargin" ? [0, s.margin[3]] : p.h.from === "rightMargin" ? [s.w - s.margin[1], s.w] : p.h.from === "margin" ? [s.margin[3], s.w - s.margin[1]] : [col || s.margin[3], (col || s.margin[3]) + s.columns[Math.min(this.column, s.columns.length - 1)].w];
    return p.h.align === "left" ? a : p.h.align === "right" ? b - w : p.h.align === "center" ? (a + b - w) / 2 : a + (p.h.at ?? 0);
  }

  /** Top and bottom of what a drawing's height is told from. */
  private span(d: Drawing, s: Section): [number, number] {
    const f = d.place!.v.from;
    return f === "page" ? [0, s.h] : f === "topMargin" ? [0, s.margin[0]] : f === "bottomMargin" ? [s.h - s.margin[2], s.h] : [this.page.top, this.page.bottom];
  }

  private covers(d: Drawing, s: Section) {
    const v = d.place!.v;
    if (v.from === "paragraph" || v.from === "line") return false;
    const [a, b] = this.span(d, s);
    const y = v.align === "bottom" ? b - d.h : v.align === "center" ? (a + b - d.h) / 2 : (v.align ? a : v.from === "margin" ? s.margin[0] : a) + (v.at ?? 0);
    return y < this.y - 2 && y + d.h > this.page.top + 2;
  }

  private float(d: Drawing & { ops?: Op[] }, s: Section, paraTop: number) {
    const pl = d.place!;
    const page = this.page;
    const x = this.floatX(pl, d.w, s, this.colX(s));
    const [a, b] = this.span(d, s);
    let y = pl.v.align === "top" ? a : pl.v.align === "bottom" ? b - d.h : pl.v.align === "center" ? (a + b - d.h) / 2 : (pl.v.from === "paragraph" || pl.v.from === "line" ? paraTop : pl.v.from === "margin" ? s.margin[0] : a) + (pl.v.at ?? 0);
    if (pl.v.from === "paragraph" && pl.wrap !== "none" && d.h < s.h && y + d.h > s.h) y = Math.max(0, s.h - d.h);
    const ops = d.ops ? shift(d.ops, x, y) : this.drawing(d, x, y);
    const list = pl.behind ? page.under : page.over;
    const z = pl.z ?? 0;
    const at = list.findIndex((l) => l.z > z);
    list.splice(at < 0 ? list.length : at, 0, { z, ops });
    if (pl.wrap === "none") return;
    const [t, r, bo, l] = pl.dist;
    const hole: Hole = { x0: x - l, x1: x + d.w + r, y0: y - t, y1: y + d.h + bo, ...(pl.wrap === "topBottom" && { across: true }) };
    if (!page.holes.some((h) => Math.abs(h.x0 - hole.x0) + Math.abs(h.y0 - hole.y0) < 1)) page.holes.push(hole);
    // Text above it on this page was placed before the picture was known.
    if (hole.y0 < this.y - 2 && !page.first === !page.first && !(this.early.get(page.index) ?? []).some((h) => Math.abs(h.x0 - hole.x0) + Math.abs(h.y0 - hole.y0) < 1) && hole.y1 > page.top) this.late.set(page.index, [...(this.late.get(page.index) ?? []), hole]);
  }

  /** Headers, footers, notes and borders, when the number of pages is known. */
  finish() {
    this.guess = { pages: this.pages.length, sections: this.sectionPages };
    for (const pg of this.pages) {
      const s = pg.section;
      const width = s.w - s.margin[1] - s.margin[3];
      this.nowPage = pg.number;
      this.page = pg;
      this.column = 0;
      const body = pg.ops;
      if (s.valign && s.valign !== "top" && body.length && !pg.holes.length) {
        const low = Math.max(...body.map((o) => ("h" in o ? o.y + o.h : o.y)));
        const free = pg.bottom - low;
        if (free > 0) pg.ops = shift(body, 0, s.valign === "center" ? free / 2 : free);
      }
      if (pg.notes.length) {
        const h = total(pg.notes);
        const y = pg.bottom - h;
        pg.ops.push({ k: "line", x: s.margin[3], y: y - NOTE_LINE * 0.4, dx: Math.min(144, width), dy: 0, w: 0.5, color: "000000" }, ...shift(stack(pg.notes), s.margin[3], y));
      }
      const edge: Op[] = [];
      const keep = [pg.under, pg.over];
      pg.under = [];
      pg.over = [];
      for (const which of ["header", "footer"] as const) {
        const blocks = this.side(s, which, pg.first, pg.odd);
        if (!blocks) continue;
        const strips: Strip[] = [];
        blocks.forEach((b, i) => {
          if (b.t === "table" && b.place) strips.push({ before: 0, after: 0, h: 0, ops: [], floats: [this.placed(b, width)] });
          else strips.push(...this.block(blocks, i, width, {}));
        });
        const h = total(strips);
        let y = which === "header" ? s.headerAt : s.h - s.footerAt - h;
        for (const x of strips) {
          for (const d of x.floats ?? []) this.float(d, s, y + x.before);
          y += x.before + x.h + x.after;
        }
        edge.push(...shift(stack(strips), s.margin[3], which === "header" ? s.headerAt : s.h - s.footerAt - h));
      }
      const b = s.borders;
      if (b) {
        const g = (e?: Edge) => e?.space ?? 0;
        const x0 = b.fromText ? s.margin[3] - g(b.left) : g(b.left);
        const x1 = b.fromText ? s.w - s.margin[1] + g(b.right) : s.w - g(b.right);
        const y0 = b.fromText ? s.margin[0] - g(b.top) : g(b.top);
        const y1 = b.fromText ? s.h - s.margin[2] + g(b.bottom) : s.h - g(b.bottom);
        if (edgeOn(b.top)) edge.push(...rule2(b.top!, x0, y0, x1 - x0, 0));
        if (edgeOn(b.bottom)) edge.push(...rule2(b.bottom!, x0, y1, x1 - x0, 0));
        if (edgeOn(b.left)) edge.push(...rule2(b.left!, x0, y0, 0, y1 - y0));
        if (edgeOn(b.right)) edge.push(...rule2(b.right!, x1, y0, 0, y1 - y0));
      }
      // Everything in the header and footer is behind the page's own pictures.
      const flat = (l: PageState["under"]) => l.flatMap((x) => x.ops);
      pg.ops = onDark(joinRects([...flat(pg.under), ...edge, ...flat(pg.over), ...flat(keep[0]), ...pg.ops, ...flat(keep[1])]));
    }
  }
}

/** How much narrower the spaces of a justified line may get to fit one more word. */
/** How far spaces are squeezed at most, and how much better it must be than stretching: measured in documents exported by Word. */
const SQUEEZE: Record<string, [number, number]> = { Aptos: [0.3, 2], Calibri: [0.3, 1], Cambria: [0.25, 1.35], other: [0.252, 2] };

/** The room of the short line above the notes. */
const NOTE_LINE = 13;

const spacesIn = (s: string) => { let n = 0; for (const c of s) if (c === " ") n++; return n; };

const move = (s: Strip, dx: number, block?: number): Strip => ({ ...s, block, ops: shift(s.ops, dx, 0), ...(s.repeat && { repeat: s.repeat.map((r) => move(r, dx)) }), ...(s.split && { split: (room: number, force?: boolean) => { const c = s.split!(room, force); return c && [move(c[0], dx), move(c[1], dx)]; } }) });

/** Strips under each other, from 0 down. */
function stack(strips: Strip[], room = Infinity): Op[] {
  const out: Op[] = [];
  let y = 0;
  let was: Strip | undefined;
  for (const s of strips) {
    y += between(was, s);
    if (y > room) break;
    out.push(...shift(s.ops, 0, y));
    y += s.h;
    was = s;
  }
  return out;
}

/** How many strips from i fit in a height, with those that stay together kept whole. */
function fill(q: Strip[], i: number, H: number): number {
  let y = 0;
  let good = i;
  for (let k = i; k < q.length; k++) {
    y += (k === i ? 0 : between(q[k - 1], q[k])) + q[k].h;
    if (y > H + EPS) return good === i && k > i ? i : good;
    if (!q[k].glue) good = k + 1;
  }
  return q.length;
}

/** The strips of a cell that fit, and the rest. */
function take(list: Strip[], room: number, force = false): [Strip[], Strip[]] {
  let y = 0;
  let good = 0;
  for (let k = 0; k < list.length; k++) {
    y += between(list[k - 1], list[k]) + list[k].h;
    // The room after a paragraph counts too when more follows it.
    if (y + (k < list.length - 1 && !list[k].glue ? list[k].after : 0) > room + EPS) {
      if (force) good = k;
      const cut = good === k && (force || !list[k].whole) ? list[k].split?.(room - (y - list[k].h), force) : null;
      if (cut) return [[...list.slice(0, k), { ...cut[0], before: list[k].before }], [cut[1], ...list.slice(k + 1)]];
      break;
    }
    if (!list[k].glue) good = k + 1;
    if (k === list.length - 1) good = list.length;
  }
  const rest = list.slice(good);
  if (rest.length && good) rest[0] = { ...rest[0], before: 0 };
  return [list.slice(0, good), rest];
}

/** A border line. Double lines are two thin ones. */
function rule2(e: Edge, x: number, y: number, dx: number, dy: number, corners = false): Op[] {
  const color = e.color ?? "000000";
  const grow = corners ? e.w / 2 : 0;
  const one = (o: number, w: number): Op => ({ k: "line", x: x + (dx ? -grow : o), y: y + (dx ? o : 0), dx: dx ? dx + grow * 2 : 0, dy, w, color, ...(e.style === "dotted" || e.style === "dash" ? { style: e.style } : {}) });
  if (e.style === "double") return [one(-e.w / 3, e.w / 3), one(e.w / 3, e.w / 3)];
  return [one(0, e.w)];
}

/** Text without a colour of its own is white on a dark cell. */
function onDark(ops: Op[]): Op[] {
  const dark = new Map<string, boolean>();
  const isDark = (c: string) => {
    let d = dark.get(c);
    if (d === undefined) {
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
      dark.set(c, (d = r * 0.299 + g * 0.587 + b * 0.114 < 60));
    }
    return d;
  };
  const rects: (Op & { k: "rect" })[] = [];
  for (const o of ops) {
    if (o.k === "rect") rects.push(o);
    else if (o.k === "group") onDark(o.ops);
    else if (o.k === "text" && !o.color && rects.length) {
      const y = o.y - o.size * 0.3;
      const back = rects.findLast((r) => r.x <= o.x + 1 && r.x + r.w >= o.x + 1 && r.y <= y && r.y + r.h >= y);
      if (back && isDark(back.color)) o.color = "FFFFFF";
    }
  }
  return ops;
}

/** Boxes of one colour under each other become one, so no thin lines show between them. */
function joinRects(ops: Op[]): Op[] {
  const out: Op[] = [];
  let last: (Op & { k: "rect" }) | undefined;
  // The line between two rows belongs to both, and is drawn once.
  const seen = new Set<string>();
  for (const o of ops) {
    if (o.k === "line") {
      const key = [o.x, o.y, o.dx, o.dy, o.w].map((v) => v.toFixed(1)).join() + o.color + (o.style ?? "");
      if (seen.has(key)) continue;
      seen.add(key);
    }
    if (o.k === "rect") {
      if (last && last.color === o.color && Math.abs(last.x - o.x) < 0.05 && Math.abs(last.w - o.w) < 0.05 && Math.abs(last.y + last.h - o.y) < 0.6 && !coloursBetween(out, last)) {
        last.h = o.y + o.h - last.y;
        continue;
      }
      last = { ...o };
      out.push(last);
      continue;
    }
    out.push(o);
  }
  return out;
}
const coloursBetween = (out: Op[], last: Op) => out.lastIndexOf(last) < out.length - 400;
