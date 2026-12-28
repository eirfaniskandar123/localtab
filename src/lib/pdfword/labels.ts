/** Bullets and numbers in front of lines. */
import { fromSymbolFont } from "@/lib/word/symbols";
import type { PWord } from "./page";

export type NumFormat = "decimal" | "lowerLetter" | "upperLetter" | "lowerRoman" | "upperRoman";
export interface Label {
  /** As it stands in the file. */
  text: string;
  bullet: boolean;
  /** A dash, a small o or a star also start ordinary lines. */
  weak: boolean;
  format?: NumFormat;
  /** Other ways to read it: c. is the third letter, and 100. */
  also?: { format: NumFormat; value: number };
  /** One value for each level, such as 2 and 3 for 2.3. */
  values: number[];
  before: string;
  after: string;
  /** How many words it takes up. */
  words: number;
  x: number;
  x2: number;
  /** Where the text behind it starts. */
  textX: number;
}

const STRONG = /^[•●■▪◆❖➢➤►▶✓✔✗✘□○◦‣⁃◼▸❑❒❏◘➔→⇒★☆✦\uf000-\uf0ff]$/u;
const WEAK = /^[-–—*o§·−+>»]$/;
const roman = (s: string) => {
  const V: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
  let n = 0;
  const a = [...s.toLowerCase()].map((c) => V[c]);
  a.forEach((v, i) => (n += v < (a[i + 1] ?? 0) ? -v : v));
  return n;
};
/** What a Roman number stands for, or 0. */
export const romanValue = (s: string) => (/^([ivxlc]+|[IVXLC]+)$/.test(s) && romanOf(roman(s)) === s.toLowerCase() ? roman(s) : 0);
export const romanOf = (n: number) => {
  let s = "";
  for (const [v, t] of [[100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]] as const) while (n >= v) (s += t), (n -= v);
  return s;
};

export function labelOf(words: PWord[]): Label | null {
  if (words.length < 2) return null;
  let text = words[0].s;
  let n = 1;
  while (n < words.length && n < 4 && words[n].glue && words[n].x - words[n - 1].x - words[n - 1].w < words[n].size * 0.12 && text.length < 8) text += words[n++].s;
  if (n >= words.length) return null;
  const last = words[n - 1];
  const x2 = last.x + last.w;
  const textX = words[n].x;
  const gap = (textX - x2) / words[n].size;
  if (gap < 0.1 || gap > 6 || words[0].vert) return null;
  const base = { text, words: n, x: words[0].x, x2, textX, before: "", after: "", values: [] as number[] };
  const sign = [...text].length === 1;
  if (sign && (STRONG.test(text) || (words[0].font.symbol && !/[\w\d]/.test(text)))) return { ...base, bullet: true, weak: false };
  if (sign && WEAK.test(text)) return gap > 0.42 ? { ...base, bullet: true, weak: true } : null;
  if (text.length > 12) return null;
  const m = /^([(\[]?)(\d{1,3}(?:\.\d{1,3})*|[a-zA-Z]|[ivxl]{2,6}|[IVXL]{2,6})([.)\]:]{0,2})$/.exec(text);
  if (!m) return null;
  const [, before, body, after] = m;
  if (/^\d/.test(body)) {
    const values = body.split(".").map(Number);
    if (!after && values.length === 1 && gap < 0.6) return null;
    if (values[0] > 299) return null;
    return { ...base, bullet: false, weak: !after || gap < 0.3, format: "decimal", values, before, after };
  }
  if (!after) return null;
  const low = body === body.toLowerCase();
  const letter = body.length === 1 ? { format: (low ? "lowerLetter" : "upperLetter") as NumFormat, value: body.toLowerCase().charCodeAt(0) - 96 } : null;
  const rom = /^[ivxlc]+$/i.test(body) && romanOf(roman(body)) === body.toLowerCase() ? { format: (low ? "lowerRoman" : "upperRoman") as NumFormat, value: roman(body) } : null;
  const first = body.length === 1 && !/[iv]/i.test(body) ? (letter ?? rom) : (rom ?? letter);
  if (!first) return null;
  const other = first === rom ? letter : rom;
  return { ...base, bullet: false, weak: gap < 0.35 || (body.length === 1 && after === "." && !low), format: first.format, values: [first.value], before, after, ...(other && { also: other }) };
}

/** The sign and font to write for a bullet. */
export function bulletSign(text: string, raw: string): { sign: string; font?: string } {
  const c = text.codePointAt(0)!;
  if (c >= 0xf000 && c <= 0xf0ff) {
    const font = /wingdings ?2|wingdings-?2/i.test(raw) ? "Wingdings 2" : /wingdings ?3|wingdings-?3/i.test(raw) ? "Wingdings 3" : /webdings/i.test(raw) ? "Webdings" : /wingdings/i.test(raw) ? "Wingdings" : "Symbol";
    return { sign: text, font };
  }
  return { sign: text === "·" ? "•" : text };
}
export const plainSign = (s: string, raw: string) => {
  const b = bulletSign(s, raw);
  return b.font ? fromSymbolFont(s, b.font) : s;
};
