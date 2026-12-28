/** Cuts a paragraph into words, spaces, tabs and pictures, each with its size. */
import { type Fonts, isCjk, type Look, type Piece } from "./fonts";
import type { Block, Doc, Drawing, Inline, Para, RunProps } from "./model";
import { formatNumber } from "./styles";

export interface Tok {
  t: "word" | "space" | "tab" | "break" | "picture" | "float";
  text: string;
  props: RunProps;
  look: Look;
  /** The size it is drawn at. Raised and lowered letters are smaller. */
  size: number;
  w: number;
  up: number;
  down: number;
  gap: number;
  /** Above the line the letters stand on. */
  raise: number;
  /** A line may end after it. */
  brk?: boolean;
  link?: string;
  note?: { kind: "foot" | "end"; id: string };
  drawing?: Drawing;
  kind?: "line" | "page" | "column";
  /** The list number in front. */
  label?: "left" | "center" | "right";
}

export interface Numbers {
  page: string;
  pages: number;
  sectionPages: number;
}

const SMALL = 0.65;
/** Closing marks stay with the letter before them. */
const CLOSERS = /[、。，．！？：；）］｝」』】〉》”’%‰℃)\]},.!?:;]/;
const OPENERS = /[（［｛「『【〈《“‘(\[{]/;

const lookOf = (p: RunProps, cjk = false): Look => ({ font: cjk && p.eastFont ? p.eastFont : p.font, bold: p.bold, italic: p.italic });
const cjkIn = (s: string) => /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\uff00-\uffef]/.test(s);

/** Text in one look: small capitals are drawn as capitals of a smaller size. */
function cases(text: string, p: RunProps): { text: string; scale: number }[] {
  if (p.caps) return [{ text: text.toUpperCase(), scale: 1 }];
  if (!p.smallCaps) return [{ text, scale: 1 }];
  const out: { text: string; scale: number }[] = [];
  for (const ch of text) {
    const small = ch !== ch.toUpperCase();
    const last = out.at(-1);
    if (last && (last.scale < 1) === small) last.text += ch.toUpperCase();
    else out.push({ text: ch.toUpperCase(), scale: small ? 0.8 : 1 });
  }
  return out;
}

export function sizeOf(fonts: Fonts, p: RunProps, look = lookOf(p)) {
  const s = p.vert ? p.size * SMALL : p.size;
  const l = fonts.lineSize(look);
  const raise = (p.raise ?? 0) + (p.vert === "super" ? p.size * 0.34 : p.vert === "sub" ? -p.size * 0.14 : 0);
  // A raised letter doesn't make its line higher when it fits beside the normal ones.
  return { size: s, up: l.up * s + (p.vert ? 0 : raise), down: l.down * s - (p.vert ? 0 : raise), gap: l.gap * s, raise };
}

export function tokens(para: Para, fonts: Fonts, n: Numbers): Tok[] {
  const out: Tok[] = [];
  const text = (s: string, p: RunProps, more: Partial<Tok> = {}) => {
    for (const c of cases(s, p)) {
      // Letters, spaces and Chinese letters apart.
      for (const m of c.text.matchAll(/ +|[^ ]+/g)) {
        const parts = m[0][0] === " " ? [m[0]] : split(m[0]);
        for (const part of parts) {
          const look = lookOf(p, cjkIn(part));
          const z = sizeOf(fonts, p, look);
          const size = z.size * c.scale;
          const w = (fonts.width(part, look, size) + [...part].length * (p.spacing ?? 0)) * (p.stretch ?? 1);
          const space = part[0] === " ";
          out.push({ t: space ? "space" : "word", text: part, props: p, look, ...z, size, w, ...(!space && canBreak(part) && { brk: true }), ...more });
        }
      }
    }
  };
  if (para.label && (para.label.text || para.label.suffix !== "none")) {
    const { text: s, props: p, align, suffix } = para.label;
    const look = lookOf(p, cjkIn(s));
    const z = sizeOf(fonts, p, look);
    const label: Tok = { t: "word", text: p.caps ? s.toUpperCase() : s, props: { ...p, underline: undefined }, look, ...z, w: fonts.width(s, look, z.size) + [...s].length * (p.spacing ?? 0), label: align };
    out.push(label);
    if (suffix !== "none") out.push({ ...label, t: suffix === "tab" ? "tab" : "space", text: suffix === "tab" ? "" : " ", w: suffix === "tab" ? 0 : fonts.width(" ", look, z.size), label: suffix === "tab" ? align : undefined });
  }
  for (const i of para.items as Inline[]) {
    const p = i.props;
    const link = "link" in i && i.link ? { link: i.link } : {};
    if (i.t === "text") text(i.text, p, link);
    else if (i.t === "field") text(i.kind === "page" ? n.page : formatNumber(i.kind === "pages" ? n.pages : n.sectionPages, i.format ?? "decimal"), p);
    else if (i.t === "note") {
      if (i.label) text(i.label, p, { note: { kind: i.kind, id: i.id }, ...link });
      else out.push({ t: "word", text: "", props: p, look: lookOf(p), ...sizeOf(fonts, p), w: 0, note: { kind: i.kind, id: i.id } });
    } else if (i.t === "tab") out.push({ t: "tab", text: "", props: p, look: lookOf(p), ...sizeOf(fonts, p), w: 0 });
    else if (i.t === "break") out.push({ t: "break", kind: i.kind, text: "", props: p, look: lookOf(p), ...sizeOf(fonts, p), w: 0 });
    else if (i.place) out.push({ t: "float", text: "", props: p, look: lookOf(p), size: p.size, up: 0, down: 0, gap: 0, raise: 0, w: 0, drawing: i });
    else out.push({ t: "picture", text: "", props: p, look: lookOf(p), size: p.size, up: i.h + (p.raise ?? 0), down: 0, gap: 0, raise: p.raise ?? 0, w: i.w, drawing: i, brk: true, ...link });
  }
  return out;
}

/** A word cut where a line may end inside it: after hyphens and dashes, and between Chinese letters. */
function split(s: string): string[] {
  const out: string[] = [];
  let cur = "";
  const cs = [...s];
  for (let i = 0; i < cs.length; i++) {
    cur += cs[i];
    const next = cs[i + 1];
    if (next === undefined) break;
    const a = isCjk(cs[i].codePointAt(0)!);
    const b = isCjk(next.codePointAt(0)!);
    if (((a || b) && !CLOSERS.test(next) && !OPENERS.test(cs[i])) || (/[-\u2013\u2014]/.test(cs[i]) && i > 0 && !/[-\u2013\u2014]/.test(next)) || cs[i] === "\u200b") {
      out.push(cur);
      cur = "";
    }
  }
  if (cur) out.push(cur);
  return out;
}

const canBreak = (s: string) => {
  const last = s.at(-1)!;
  return (/[-\u2013\u2014\u200b]/.test(last) && s.length > 1) || (isCjk(last.codePointAt(0)!) && !OPENERS.test(last));
};

/** Every text with its look, so its fonts can be fetched before anything is measured. */
export function* texts(doc: Doc): Generator<[string, Look]> {
  const walk = function* (blocks: Block[]): Generator<[string, Look]> {
    for (const b of blocks) {
      if (b.t === "table") {
        for (const r of b.rows) for (const c of r.cells) yield* walk(c.blocks);
        continue;
      }
      if (b.label) yield [b.label.text + b.label.text.toUpperCase(), lookOf(b.label.props, cjkIn(b.label.text))];
      for (const i of b.items) {
        if (i.t === "text" || i.t === "note") {
          const t = i.t === "text" ? i.text : i.label;
          const s = i.props.caps || i.props.smallCaps ? t.toUpperCase() : t;
          yield [s, lookOf(i.props)];
          if (i.props.eastFont && cjkIn(s)) yield [s, lookOf(i.props, true)];
        } else if (i.t === "field") yield ["0123456789ivxlcdmIVXLCDM-", lookOf(i.props)];
        else if (i.t === "tab") yield [".-_", lookOf(i.props)];
        else if (i.t === "drawing") for (const p of i.parts.flatMap((x) => [x, ...(x.parts ?? [])])) if (p.shape?.text) yield* walk(p.shape.text.blocks);
      }
    }
  };
  yield* walk(doc.body);
  for (const n of [...doc.footnotes.values(), ...doc.endnotes.values()]) yield* walk(n);
  const sections = [...doc.body.flatMap((b) => (b.t === "p" && b.section ? [b.section] : [])), doc.last];
  for (const s of sections) for (const side of [s.header, s.footer]) for (const b of [side.default, side.first, side.even]) if (b) yield* walk(b);
}

export type { Piece };
