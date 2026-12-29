import type { PDFDocumentProxy } from "pdfjs-dist";
import { notLoaded } from "@/lib/stale-build";
import { PDFJS_ASSETS } from "./pdfjs-assets";

let lib: Promise<typeof import("pdfjs-dist")> | null = null;

/**
 * PDF.js, loaded the first time a page is drawn. Its worker runs off the main thread. This is its build for older browsers:
 * the usual one needs features that only came in 2025 and 2026 (Map.getOrInsertComputed), and draws nothing without them.
 */
export function pdfjs() {
  lib ??= import("pdfjs-dist/legacy/build/pdf.mjs").then(
    (m) => {
      m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      return m;
    },
    (e) => {
      // The connection dropped. The next file asks again.
      lib = null;
      throw e;
    },
  );
  return lib;
}

/** A short reason a PDF can't be drawn. */
export function renderError(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === "PasswordException") return "it's locked with a password";
  return notLoaded(e) ?? "it doesn't open as a PDF";
}

const docs = new WeakMap<File, Promise<PDFDocumentProxy>>();

/** Open a PDF for drawing. Each file is opened once and shared by its thumbnails. */
export function openForRender(file: File): Promise<PDFDocumentProxy> {
  let p = docs.get(file);
  if (!p) {
    p = file.arrayBuffer().then(async (buf) => (await pdfjs()).getDocument({ data: new Uint8Array(buf), standardFontDataUrl: `${PDFJS_ASSETS}/standard_fonts/`, wasmUrl: `${PDFJS_ASSETS}/wasm/` }).promise);
    p.catch((e) => notLoaded(e) && docs.delete(file));
    docs.set(file, p);
  }
  return p;
}

/** Largest side of a drawn page, so print sizes don't run out of memory. */
const MAX_SIDE = 6000;

/** Draw one page (counted from 1) onto a canvas at the given scale, where 1 = 72 dpi. `turn` is an extra turn, in degrees. */
export async function renderPage(doc: PDFDocumentProxy, n: number, scale: number, turn = 0): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(n);
  const rotation = (((page.rotate + turn) % 360) + 360) % 360;
  const base = page.getViewport({ scale: 1, rotation });
  const k = Math.min(scale, MAX_SIDE / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale: k, rotation });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvas, viewport, background: "#ffffff" }).promise;
  page.cleanup();
  return canvas;
}

/** A picture of a page, as a blob URL. `width` is the width of the page before its extra turn. */
export async function thumbnail(file: File, n = 1, width = 220, turn = 0): Promise<string> {
  const doc = await openForRender(file);
  const page = await doc.getPage(n);
  const scale = width / page.getViewport({ scale: 1 }).width;
  const canvas = await renderPage(doc, n, scale, turn);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
  return blob ? URL.createObjectURL(blob) : "";
}
