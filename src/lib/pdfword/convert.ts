/** A PDF into a Word file. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Word } from "@/lib/office/pdf-tables";
import { Fonts } from "@/lib/word/fonts";
import { takeApart, type PictureItem } from "./blocks";
import { type FDoc, flowOf } from "./flow";
import { fitPages, type Load } from "./fit";
import { type PPage, readPage } from "./page";
import { isScan, readScan, showHidden } from "./scan";
import { type Drawn, writeDocx } from "./write";

export interface PdfWordOptions {
  /** Which pages, from 1. All of them when left out. */
  pages?: number[];
  /** Follow the file's own marks for headers and footers. */
  hints?: boolean;
  title?: string;
  /** Words read from a page that is a picture, by page number. */
  read?: Map<number, { words: Word[]; w: number; h: number }>;
  /** Reads a font file of the site. */
  load?: Load;
  onPage?: (done: number, all: number) => void;
}
export interface PdfWordResult {
  bytes: Uint8Array;
  doc: FDoc;
  pages: PPage[];
  /** Pages that are pictures and haven't been read. They stay pictures. */
  scans: number[];
}

export async function pdfToWord(pdf: PDFDocumentProxy, OPS: Record<string, number>, draw: (p: PictureItem) => Promise<Drawn | null>, o: PdfWordOptions = {}): Promise<PdfWordResult> {
  const list = o.pages ?? Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  const pages: PPage[] = [];
  for (const [i, n] of list.entries()) {
    pages.push(await readPage(await pdf.getPage(n), OPS));
    o.onPage?.(i + 1, list.length);
  }
  const fonts = new Fonts();
  const scans: number[] = [];
  pages.forEach((p, i) => {
    const words = o.read?.get(p.n);
    if (words) pages[i] = readScan(p, words, fonts);
    else if (p.scanned) pages[i] = showHidden(p, fonts);
    else if (isScan(p)) scans.push(p.n);
  });
  const doc = flowOf(pages.map(takeApart), fonts, { hints: o.hints });
  await fitPages(doc, pages.length, o.load);
  return { bytes: await writeDocx(doc, draw, { title: o.title }), doc, pages, scans };
}
