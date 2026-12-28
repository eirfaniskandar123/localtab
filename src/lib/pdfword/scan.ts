/** Pages that are pictures: which ones they are, and words read from them as if they were typed. */
import type { Fonts } from "@/lib/word/fonts";
import { linesFrom, type Word } from "@/lib/office/pdf-tables";
import { lookOfFont } from "./fonts";
import type { PPage, PWord } from "./page";

/** Fewer letters than this, over a picture of the whole page, is a page number or a stamp. */
const FEW = 40;

const covers = (p: PPage) => p.pictures.reduce((a, q) => a + q.w * q.h, 0) > p.w * p.h * 0.5;
/** A picture of a page, without words that can be used. */
export const isScan = (p: PPage) => !p.scanned && covers(p) && p.words.reduce((a, w) => a + w.s.length, 0) < FEW;

/** Lines of a scan never start at exactly the same place. The ones that nearly do are set straight. */
function straight<T extends { i: Word[]; h: number }>(lines: T[]): T[] {
  const starts = lines.map((l) => l.i[0]?.x ?? 0).toSorted((a, b) => a - b);
  const edges: { from: number; to: number; at: number }[] = [];
  for (let i = 0; i < starts.length; ) {
    let j = i;
    while (j + 1 < starts.length && starts[j + 1] - starts[i] < 6) j++;
    edges.push({ from: starts[i], to: starts[j], at: starts[(i + j) >> 1] });
    i = j + 1;
  }
  return lines.map((l) => {
    const x = l.i[0]?.x ?? 0;
    const e = edges.find((q) => x >= q.from && x <= q.to);
    return e ? { ...l, i: l.i.map((w) => ({ ...w, x: w.x + e.at - x })) } : l;
  });
}

/**
 * Sizes and a font for words read from a picture. The reader only knows how wide a word is, so the size is the one
 * at which Word's letters are as wide. Lines then end at the same words. Sizes that are nearly the same become one.
 */
export function typed(words: Word[], fonts: Fonts): PWord[] {
  const font = lookOfFont({ name: "Calibri" });
  const look = { font: font.family, bold: false, italic: false };
  const lines = straight(linesFrom(words)).map((l) => {
    const real = l.i.reduce((a, w) => a + w.w, 0);
    const ours = l.i.reduce((a, w) => a + fonts.known(w.s, look, 1), 0);
    const size = ours > 0 ? real / ours : l.h;
    // A line of one or two signs says little about its size.
    return { ...l, size: Math.min(l.h * 1.7, Math.max(l.h * 0.8, size)), n: l.i.reduce((a, w) => a + w.s.length, 0) };
  });
  const usual = (of: (l: (typeof lines)[0]) => number) => {
    const all = lines.flatMap((l) => Array.from({ length: l.n }, () => of(l))).toSorted((a, b) => a - b);
    return all[all.length >> 1];
  };
  const body = usual((l) => l.size) ?? 11;
  const tall = usual((l) => l.h) ?? 9;
  const steps = new Map<number, number>();
  return lines.flatMap((l) => {
    let size = Math.abs(l.size - body) < body * (Math.abs(l.h - tall) < tall * 0.15 ? 0.3 : 0.16) || l.n < 6 ? body : l.size;
    const step = [...steps.keys()].find((s) => Math.abs(s - size) < s * 0.08);
    if (step === undefined) steps.set(size, 1);
    else size = step;
    size = Math.round(size * 2) / 2;
    // The reader tells words apart even where it sees hardly any space. That space has to stay.
    return l.i.map((w, i): PWord => {
      const room = i + 1 < l.i.length ? l.i[i + 1].x - w.x - size * 0.22 : Infinity;
      return { s: w.s, x: w.x, y: l.y, w: Math.max(w.w * 0.5, Math.min(w.w, room)), size, font, color: "000000" };
    });
  });
}

/** The page with the words that were read. Its picture goes, or the words would stand over themselves. */
export function readScan(p: PPage, read: { words: Word[]; w: number; h: number }, fonts: Fonts): PPage {
  return { ...p, w: read.w, h: read.h, words: typed(read.words, fonts), turned: [], boxes: [], art: [], pictures: [], links: [], shades: [], scanned: true };
}

/** A scan that already has its words, laid unseen over the picture. */
export function showHidden(p: PPage, fonts: Fonts): PPage {
  const words = typed(p.words.map((w) => ({ s: w.s, x: w.x, y: w.y, w: w.w, h: w.size * 0.8 })), fonts);
  return { ...p, words, pictures: p.pictures.filter((q) => q.w * q.h < p.w * p.h * 0.5) };
}
