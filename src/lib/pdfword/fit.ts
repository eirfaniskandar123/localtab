/**
 * A page of the PDF should still be one page in Word.
 * Word's lines stand a little differently, so a full page can run over by a line. When the next page starts with a
 * break of its own, that line would get a page to itself. Here the new file is laid out as Word would, and the text
 * between two breaks is set a little closer when it runs over.
 */
import type { Block, Doc } from "@/lib/word/model";
import { Fonts } from "@/lib/word/fonts";
import { layoutWord } from "@/lib/word/layout";
import { readWord } from "@/lib/word/read";
import { texts } from "@/lib/word/tokens";
import type { FDoc } from "./flow";
import type { FBlock, FPara, FTable } from "./paras";
import { writeDocx } from "./write";

/** Points kept free at the foot of the page while measuring, for what Word does differently. */
const CARE = 14;
/** How close: the space between paragraphs, and the lines themselves. */
const STEPS = [[0.9, 1], [0.75, 0.99], [0.6, 0.975], [0.45, 0.96], [0.3, 0.945]] as const;
const DOT = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

export type Load = (url: string) => Promise<Uint8Array>;

interface Run {
  /** The page of the PDF it starts on. */
  page: number;
  /** How many pages it had there. */
  pages: number;
  blocks: FBlock[];
}

function runsOf(d: FDoc, total: number): Run[] {
  const out: Run[] = [];
  for (const s of d.sections) {
    if (s.start === "nextPage" || !out.length) out.push({ page: s.from, pages: 1, blocks: [] });
    s.blocks.forEach((b, i) => {
      if (b.newPage && b.onPage !== undefined && (i || s.start !== "nextPage")) out.push({ page: b.onPage, pages: 1, blocks: [] });
      out.at(-1)!.blocks.push(b);
    });
  }
  out.forEach((r, i) => (r.pages = Math.max(1, (out[i + 1]?.page ?? total) - r.page)));
  return out;
}

const sectionsOf = (doc: Doc) => new Set([...doc.body.flatMap((b: Block) => (b.t === "p" && b.section ? [b.section] : [])), doc.last]);

/** The sizes as they came from the PDF, to scale from and to go back to. */
interface Kept {
  p?: [FPara, before: number, after: number, line: number];
  t?: [FTable, number[]];
}
function keep(blocks: FBlock[], out: Kept[] = []): Kept[] {
  for (const b of blocks) {
    if (b.t === "p") out.push({ p: [b, b.before, b.after, b.line] });
    else {
      out.push({ t: [b, b.rows.map((r) => r.h)] });
      for (const r of b.rows) for (const c of r.cells) keep(c.blocks, out);
    }
  }
  return out;
}
function set(list: Kept[], gap: number, line: number) {
  for (const { p, t } of list) {
    if (p) {
      p[0].before = p[1] * gap;
      p[0].after = p[2] * gap;
      p[0].line = p[3] > 0 ? p[3] * line : p[3];
    }
    if (t) t[0].rows.forEach((r, i) => { if (!r.exact) r.h = t[1][i] * line; });
  }
}

export async function fitPages(d: FDoc, total: number, load?: Load): Promise<void> {
  const runs = runsOf(d, total);
  // On a page of its own, a tall empty space can give way a little without anyone seeing it.
  for (const r of runs) if (r.pages < 3) for (const b of r.blocks) if (b.t === "p") for (const k of ["before", "after"] as const) if (b[k] > 90) b[k] -= 10;
  const kept = runs.map((r) => keep(r.blocks));
  let fonts: Fonts | null = null;
  const open = new Set(runs.keys());
  // The text after the last break can use as many pages as it needs, but it gets the same try.
  for (let k = 0; k <= STEPS.length && open.size; k++) {
    const doc = await readWord(await writeDocx(d, async () => ({ bytes: DOT, ext: "png" }), {}));
    for (const s of sectionsOf(doc)) s.margin[2] += CARE;
    if (!fonts) {
      fonts = new Fonts(doc.fontKinds);
      await fonts.prepare(texts(doc), load);
    }
    const { forced, pages } = layoutWord(doc, fonts);
    if (forced.length !== runs.length) break;
    for (const i of open) {
      const used = (forced[i + 1] ?? pages.length) - forced[i];
      if (used <= runs[i].pages) open.delete(i);
      // In a long run one page more matters less than the room between its paragraphs.
      else if (k < (runs[i].pages < 3 ? STEPS.length : runs[i].pages < 6 ? 3 : 2)) set(kept[i], STEPS[k][0], STEPS[k][1]);
    }
  }
  // What still doesn't fit keeps its own look.
  for (const i of open) set(kept[i], 1, 1);
}
