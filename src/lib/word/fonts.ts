/**
 * Fonts for Word files. A line is measured with the widths of the font the file asks for (widths.ts), so it
 * breaks where Word breaks it. What gets drawn is a free font with a similar look, stretched a little to fill
 * the same width: Carlito for Calibri and Aptos, Caladea for Cambria, and the Liberation fonts for Arial,
 * Times New Roman and Courier New. When people let the browser read their own fonts, those are used instead.
 */
import { needsPicture } from "@/lib/sheet/fonts";
import { subsetFont } from "@/lib/sheet/subset";
import { readTtf, type Ttf } from "./ttf";
import { type Sign, SIGNS } from "./symbols";
import { LETTERS, type StyleWidths, WIDTHS } from "./widths";

export interface Look {
  /** The font the file asks for. */
  font: string;
  bold: boolean;
  italic: boolean;
}

type Family = "carlito" | "caladea" | "sans" | "serif" | "mono";
const FILES: Record<Family, string> = { carlito: "Carlito", caladea: "Caladea", sans: "LiberationSans", serif: "LiberationSerif", mono: "LiberationMono" };
const STYLE = ["Regular", "Bold", "Italic", "BoldItalic"];
const ONE = "/vendor/pdf-fonts-1/";
const TWO = "/vendor/pdf-fonts-2/";

/** Where a face comes from. "local:" faces are fonts of this computer. */
const urlOf = (face: string): string => {
  if (face === "sc") return `${ONE}NotoSansSC-Regular.ttf`;
  if (face === "kr") return `${ONE}NotoSansKR-Regular.ttf`;
  if (face === "sym") return `${TWO}Symbols.ttf`;
  const [family, k] = face.split("-") as [Family, string];
  return `${family === "carlito" ? ONE : TWO}${FILES[family]}-${STYLE[Number(k)]}.ttf`;
};

/** The free font that looks most like a font. `kind` is the family Word itself notes down for it. */
export function standIn(name: string, kind = ""): Family {
  const n = name.toLowerCase();
  if (/courier|consolas|mono|console|menlo|typewriter|fixed/.test(n) || kind === "modern") return "mono";
  if (/cambria|georgia|constantia|caladea|century|bookman|rockwell|merriweather|lora|sitka/.test(n) && !/gothic/.test(n)) return "caladea";
  if (/times|garamond|book antiqua|palatino|serif|minion|baskerville|perpetua|bodoni|goudy|caslon|bell mt|tinos|sylfaen|simsun|mincho|batang|song/.test(n) && !/sans/.test(n)) return "serif";
  if (/arial|helvetica|verdana|tahoma|trebuchet|liberation sans|century gothic|franklin|impact|lucida|microsoft sans|arimo|roboto|open sans|noto sans|montserrat|univers/.test(n)) return "sans";
  if (/calibri|aptos|segoe|candara|corbel|carlito|gill|tw cen/.test(n)) return "carlito";
  return kind === "roman" ? "serif" : kind === "swiss" ? "sans" : "carlito";
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const place = new Map<number, number>();
{
  let i = 0;
  for (const [a, b] of LETTERS) for (let c = a; c <= b; c++) place.set(c, i++);
}
const styleOf = (l: Look) => (l.bold ? 1 : 0) + (l.italic ? 2 : 0);

/** The line in the width table for a look. A missing bold or italic falls back to a style that exists. */
function tableFor(l: Look): { row: NonNullable<StyleWidths>; widths: string; exact: boolean } | null {
  const rows = WIDTHS[l.font.toLowerCase()];
  if (!rows) return null;
  const k = styleOf(l);
  const row = rows[k] ?? rows[k & 1] ?? rows[k & 2] ?? rows[0] ?? rows.find(Boolean);
  if (!row) return null;
  const w = row[5];
  return { row, widths: typeof w === "number" ? (rows[w]![5] as string) : w, exact: row === rows[k] };
}

/** One stretch of text in one font. */
export interface Piece {
  text: string;
  /** The font file, or null for scripts that the browser draws as a picture. */
  face: string | null;
  /** The font has no bold of its own. */
  thick?: boolean;
  /** One sign of a picture font, such as a bullet. */
  sign?: Sign;
  /** Its width in points, as Word would set it. */
  w: number;
}

export interface LineSize {
  /** Above and below the line the letters stand on, for a font size of 1. */
  up: number;
  down: number;
  gap: number;
}

export type Fetcher = (url: string) => Promise<Uint8Array>;
const kept = new Map<string, Promise<Ttf>>();

async function download(url: string): Promise<Uint8Array> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`couldn't download a font (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

const isHangul = (c: number) => (c >= 0x1100 && c <= 0x11ff) || (c >= 0x3130 && c <= 0x318f) || (c >= 0xac00 && c <= 0xd7ff);
export const isCjk = (c: number) => isHangul(c) || (c >= 0x2e80 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xffef) || (c >= 0x20000 && c <= 0x3134f);
/** Letters that have no shape of their own. */
const isSilent = (c: number) => c === 0xad || (c >= 0x200b && c <= 0x200f) || (c >= 0x202a && c <= 0x202e) || (c >= 0x2060 && c <= 0x2064) || c === 0xfeff || (c >= 0xfe00 && c <= 0xfe0f);

export interface LocalFont {
  family: string;
  style: number;
  bytes: () => Promise<Uint8Array>;
}

export class Fonts {
  private faces = new Map<string, Ttf>();
  /** The kind of each font, as the file's font table has it. */
  constructor(
    private kinds: Map<string, string> = new Map(),
    private pictureWidth: (text: string, l: Look, size: number) => number = (t, _l, s) => [...t].length * s * 0.55,
    private local: LocalFont[] = [],
  ) {}

  private localFace(l: Look): string | null {
    if (!this.local.length) return null;
    const n = l.font.toLowerCase();
    const k = styleOf(l);
    return this.local.some((f) => f.family.toLowerCase() === n && f.style === k) ? `local:${n}:${k}` : null;
  }

  /** The faces that could draw a letter, best first. */
  private choices(cp: number, l: Look): string[] {
    if (isHangul(cp)) return ["kr", "sc"];
    if (isCjk(cp)) return ["sc", "kr"];
    const k = styleOf(l);
    if (SIGNS[l.font.toLowerCase()]) return ["sym", `carlito-${k}`, `sans-${k}`];
    const own = this.localFace(l);
    const first = standIn(l.font, this.kinds.get(l.font.toLowerCase()));
    return [...(own ? [own] : []), `${first}-${k}`, "sym", `sans-${k}`, `carlito-${k}`];
  }

  /** Get every font file the letters need. Call it again when there are more letters. */
  async prepare(texts: Iterable<[string, Look]>, fetcher: Fetcher = download): Promise<void> {
    const looks = new Map<string, { look: Look; cps: Set<number> }>();
    for (const [text, look] of texts) {
      const key = `${look.font}|${styleOf(look)}`;
      let e = looks.get(key);
      if (!e) looks.set(key, (e = { look, cps: new Set() }));
      for (const ch of text) e.cps.add(ch.codePointAt(0)!);
    }
    // The first choice of each letter, then the next one for letters it doesn't have.
    for (let round = 0; round < 5; round++) {
      const need = new Set<string>();
      for (const { look, cps } of looks.values())
        for (const cp of cps) {
          if (cp < 32 || isSilent(cp) || needsPicture(cp)) continue;
          const list = this.choices(cp, look);
          if (list.some((f) => this.faces.get(f)?.glyph(cp))) continue;
          const next = list.find((f) => !this.faces.has(f));
          if (next) need.add(next);
        }
      if (!need.size) return;
      await Promise.all(
        [...need].map(async (f) => {
          if (f.startsWith("local:")) {
            const [, n, k] = f.split(":");
            this.faces.set(f, readTtf(await this.local.find((x) => x.family.toLowerCase() === n && x.style === Number(k))!.bytes()));
            return;
          }
          let p = kept.get(f);
          if (!p) {
            p = fetcher(urlOf(f)).then(readTtf);
            kept.set(f, p);
            p.catch(() => kept.delete(f));
          }
          this.faces.set(f, await p);
        }),
      );
    }
  }

  face(id: string): Ttf | undefined {
    return this.faces.get(id);
  }

  private drawnBy(cp: number, l: Look): string | null {
    if (needsPicture(cp)) return null;
    const list = this.choices(cp, l);
    return list.find((f) => this.faces.get(f)?.glyph(cp)) ?? list.find((f) => this.faces.has(f)) ?? null;
  }

  private widthCache = new Map<string, Map<number, { w: number; face: string | null }>>();

  /** One letter: its font, and its width in thousandths of the size. */
  private letter(cp: number, l: Look): { w: number; face: string | null } {
    const key = `${l.font}|${styleOf(l)}`;
    let m = this.widthCache.get(key);
    if (!m) this.widthCache.set(key, (m = new Map()));
    let r = m.get(cp);
    if (r) return r;
    if (isSilent(cp) || cp < 32) r = { w: 0, face: "none" };
    else {
      const face = this.drawnBy(cp, l);
      const t = tableFor(l);
      const i = t ? place.get(cp === 0x2011 ? 0x2d : cp) : undefined;
      const known = t && i !== undefined ? ((B64.indexOf(t.widths[i * 2]) << 6) | B64.indexOf(t.widths[i * 2 + 1])) : 0;
      const own = face?.startsWith("local:");
      const sign = SIGNS[l.font.toLowerCase()]?.s.get(String.fromCodePoint(cp));
      r = { w: sign ? sign.w : known && !own ? (known * 1000) / 2048 : face ? (this.faces.get(face)?.width(cp) ?? 500) : 550, face };
    }
    m.set(cp, r);
    return r;
  }

  /** Text cut into pieces that each use one font, with their widths. */
  pieces(text: string, l: Look, size: number): Piece[] {
    const out: Piece[] = [];
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      const { w, face } = this.letter(cp, l);
      if (face === "none") continue;
      const sign = face === "sym" ? SIGNS[l.font.toLowerCase()]?.s.get(ch) : undefined;
      if (sign) {
        out.push({ text: ch, face, w: (w * size) / 1000, sign, ...(l.bold && { thick: true }) });
        continue;
      }
      const last = out.at(-1);
      // A space stays with the piece before it.
      if (last && !last.sign && (last.face === face || (ch === " " && last.face))) {
        last.text += ch;
        last.w += (w * size) / 1000;
      } else out.push({ text: ch, face, w: (w * size) / 1000, ...(l.bold && (face === "sc" || face === "kr" || face === "sym") && { thick: true }) });
    }
    for (const p of out) if (!p.face) p.w = this.pictureWidth(p.text, l, size);
    return out;
  }

  width(text: string, l: Look, size: number): number {
    let w = 0;
    let picture = false;
    for (const ch of text) {
      const r = this.letter(ch.codePointAt(0)!, l);
      if (!r.face) picture = true;
      w += r.w;
    }
    return picture ? this.pieces(text, l, size).reduce((a, p) => a + p.w, 0) : (w * size) / 1000;
  }

  /** The width by the tables of Word's own fonts. It needs no font files. */
  known(text: string, l: Look, size: number): number {
    let w = 0;
    for (const ch of text) w += this.letter(ch.codePointAt(0)!, l).w;
    return (w * size) / 1000;
  }

  lineSize(l: Look): LineSize {
    const signs = SIGNS[l.font.toLowerCase()];
    if (signs) return { up: signs.up / 2048, down: signs.down / 2048, gap: 0 };
    const t = tableFor(l);
    if (t) return { up: t.row[0] / 2048, down: t.row[1] / 2048, gap: t.row[2] / 2048 };
    const s = standIn(l.font, this.kinds.get(l.font.toLowerCase()));
    const like = { carlito: "calibri", caladea: "cambria", sans: "arial", serif: "times new roman", mono: "courier new" }[s];
    const r = WIDTHS[like][0]!;
    return { up: r[0] / 2048, down: r[1] / 2048, gap: r[2] / 2048 };
  }

  /** A font file with only these letters. */
  cut(id: string, cps: Iterable<number>): Uint8Array {
    const f = this.faces.get(id)!;
    return subsetFont(f.bytes, new Map([...cps].map((c) => [c, f.glyph(c)] as [number, number])));
  }
}

/** Whether the letter widths of a font are known, so lines break where Word breaks them. */
export const sameWidth = (font: string) => !!WIDTHS[font.toLowerCase()] || !!SIGNS[font.toLowerCase()] || /^(cambria math|carlito|caladea|liberation (sans|serif|mono))$/i.test(font);
