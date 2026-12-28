/** A Word file to a PDF, start to end. */
import type { WordPdfOptions } from "./draw";
import { Fonts, type Look, sameWidth } from "./fonts";
import { needsPicture } from "@/lib/sheet/fonts";
import type { Doc } from "./model";
import type { LayoutResult } from "./layout";

export interface WordJob {
  doc: Doc;
  layout: LayoutResult;
  fonts: Fonts;
  /** Fonts whose letter widths aren't known here, so lines may break in other places. */
  guessed: string[];
  /** Some text is drawn as a picture. */
  pictures: boolean;
}

/** Read the file and lay out its pages. */
export async function planWord(bytes: Uint8Array, measure?: (text: string, look: Look, size: number) => number): Promise<WordJob> {
  const [{ readWord }, { layoutWord }, { texts }] = await Promise.all([import("./read"), import("./layout"), import("./tokens")]);
  const doc = await readWord(bytes);
  const fonts = new Fonts(doc.fontKinds, measure);
  const all = [...texts(doc)];
  await fonts.prepare(all);
  const guessed = new Map<string, number>();
  let pictures = false;
  for (const [text, look] of all) {
    if (!/[\p{L}\p{N}]/u.test(text)) continue;
    if (!pictures) pictures = [...text].some((c) => needsPicture(c.codePointAt(0)!));
    if (!sameWidth(look.font)) guessed.set(look.font, (guessed.get(look.font) ?? 0) + text.length);
  }
  return { doc, layout: layoutWord(doc, fonts), fonts, guessed: [...guessed].sort((a, b) => b[1] - a[1]).map(([f]) => f), pictures };
}

/** Draw the pages, all of them or only some (counted from 1). */
export async function drawJob(job: WordJob, o: WordPdfOptions = {}, keep?: number[]): Promise<Uint8Array> {
  const { drawWord } = await import("./draw");
  const pages = keep ? keep.map((n) => job.layout.pages[n - 1]).filter(Boolean) : job.layout.pages;
  return drawWord(job.doc, pages, job.fonts, o);
}
