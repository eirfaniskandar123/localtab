/** PDF to Word on the browser's side: opening the file, cutting its pictures and running the whole job. */
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { pdfjs } from "@/lib/pdf/render";
import { PDFJS_ASSETS } from "@/lib/pdf/pdfjs-assets";
import { planWord, drawJob, type WordJob } from "@/lib/word/convert";
import type { WordPdfOptions } from "@/lib/word/draw";
import type { Look } from "@/lib/word/fonts";
import type { PictureItem } from "./blocks";
import { onlyInk } from "./ink";
import type { PdfWordOptions, PdfWordResult } from "./convert";
import type { Drawn } from "./write";

/** Dots for each point of the page: 180 an inch, sharp on paper without making the file heavy. */
const SHARP = 2.5;
const MAX_SIDE = 4000;

async function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const { getDocument } = await pdfjs();
  // Bold, italic and the names of fonts only come with the extra properties.
  return getDocument({ data: bytes, fontExtraProperties: true, standardFontDataUrl: `${PDFJS_ASSETS}/standard_fonts/`, wasmUrl: `${PDFJS_ASSETS}/wasm/` }).promise;
}

const blobOf = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** Nothing shines through, checked on a small copy. */
function solid(c: HTMLCanvasElement): boolean {
  const s = document.createElement("canvas");
  [s.width, s.height] = [Math.min(200, c.width), Math.min(200, c.height)];
  const g = s.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(c, 0, 0, s.width, s.height);
  const d = g.getImageData(0, 0, s.width, s.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return false;
  return true;
}

/** Cuts pictures out of drawn pages. The last page is kept, since a page often has several. */
function cutter(pdf: PDFDocumentProxy, OPS: Record<string, number>) {
  let kept: { page: number; canvas: HTMLCanvasElement; k: number } | null = null;
  const paint = async (page: PDFPageProxy, only?: ReadonlySet<number>) => {
    const base = page.getViewport({ scale: 1 });
    const k = Math.min(SHARP, MAX_SIDE / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale: k });
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [Math.ceil(viewport.width), Math.ceil(viewport.height)];
    await page.render({ canvas, viewport, background: only ? "rgba(0,0,0,0)" : "#ffffff", ...(only && { operationsFilter: onlyInk(only, OPS) }) } as Parameters<PDFPageProxy["render"]>[0]).promise;
    return { canvas, k };
  };
  return async (p: PictureItem): Promise<Drawn | null> => {
    let from: { canvas: HTMLCanvasElement; k: number };
    if (p.only) from = await paint(await pdf.getPage(p.page), p.only);
    else {
      if (kept?.page !== p.page) {
        if (kept) kept.canvas.width = 0;
        kept = { page: p.page, ...(await paint(await pdf.getPage(p.page))) };
      }
      from = kept;
    }
    const { canvas, k } = from;
    const c = document.createElement("canvas");
    [c.width, c.height] = [Math.max(1, Math.round((p.x2 - p.x) * k)), Math.max(1, Math.round((p.bottom - p.top) * k))];
    c.getContext("2d")!.drawImage(canvas, -p.x * k, -p.top * k);
    if (p.only) canvas.width = 0;
    const png = await blobOf(c, "image/png");
    // A photo is far smaller as a JPG. Lines and letters stay sharp as a PNG.
    const jpg = !png || png.size < 60_000 || (p.only && !solid(c)) ? null : await blobOf(c, "image/jpeg", 0.9);
    c.width = 0;
    const use = jpg && png && jpg.size < png.size * 0.5 ? jpg : png;
    return use && { bytes: new Uint8Array(await use.arrayBuffer()), ext: use === jpg ? "jpeg" : "png" };
  };
}

export interface MadeWord extends Omit<PdfWordResult, "bytes"> {
  file: File;
  /** The new file laid out again, for the preview. */
  job: WordJob;
  view: File;
  /** Equations that became pictures. */
  equations: number;
  /** Pages with letters nobody can name, outside the pictures. */
  lost: number[];
}

export type Reads = NonNullable<PdfWordOptions["read"]>;

export async function makeWord(
  pdfFile: File,
  name: string,
  o: Pick<PdfWordOptions, "pages" | "read" | "onPage"> & { measure: (text: string, look: Look, size: number) => number; draw: WordPdfOptions; live: () => boolean },
): Promise<MadeWord | null> {
  const { OPS } = await pdfjs();
  const pdf = await openPdf(new Uint8Array(await pdfFile.arrayBuffer()));
  try {
    const { pdfToWord } = await import("./convert");
    let equations = 0;
    const cuts: PictureItem[] = [];
    const cut = cutter(pdf, OPS);
    const draw = (p: PictureItem) => {
      if (p.alt) equations++;
      if (!p.only) cuts.push(p);
      return cut(p);
    };
    const { bytes, ...rest } = await pdfToWord(pdf, OPS, draw, {
      pages: o.pages,
      read: o.read,
      hints: true,
      title: name,
      onPage: (done, all) => {
        if (!o.live()) throw new Left();
        o.onPage?.(done, all);
      },
    });
    if (!o.live()) return null;
    const lost = rest.pages.filter((p) => p.unread.some((u) => !cuts.some((c) => c.page === p.n && u.x > c.x - 2 && u.x < c.x2 + 2 && u.y > c.top - 2 && u.y < c.bottom + 2))).map((p) => p.n);
    const job = await planWord(bytes, o.measure);
    const view = await drawJob(job, o.draw);
    const part = (b: Uint8Array) => b as Uint8Array<ArrayBuffer>;
    return { ...rest, equations, lost, job, file: new File([part(bytes)], `${name}.docx`, { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), view: new File([part(view)], `${name}.pdf`, { type: "application/pdf" }) };
  } catch (e) {
    if (e instanceof Left) return null;
    throw e;
  } finally {
    void pdf.loadingTask.destroy();
  }
}
/** The visitor went on to something else. */
class Left extends Error {}
