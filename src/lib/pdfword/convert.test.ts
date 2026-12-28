import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { Block, Para } from "@/lib/word/model";
import { readWord } from "@/lib/word/read";
import type { PictureItem } from "./blocks";
import { pdfToWord, type PdfWordOptions } from "./convert";

const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
const STORY =
  "The shop opens at eight every morning and closes at six in the evening. On Fridays it closes for an hour at noon. Customers who order before ten get their parcels on the same day, and all other parcels leave with the first van of the next morning.";

/** Writes text the way a word processor does: lines that fill the width. */
function wrap(page: PDFPage, font: PDFFont, text: string, x: number, y: number, width: number, size = 11, step = 14): number {
  let line = "";
  for (const w of text.split(" ")) {
    if (font.widthOfTextAtSize(`${line} ${w}`.trim(), size) > width) {
      page.drawText(line, { x, y, size, font });
      y -= step;
      line = w;
    } else line = `${line} ${w}`.trim();
  }
  page.drawText(line, { x, y, size, font });
  return y - step;
}

async function convert(make: (d: PDFDocument, f: { plain: PDFFont; bold: PDFFont }) => void | Promise<void>, o: PdfWordOptions = {}) {
  const d = await PDFDocument.create();
  await make(d, { plain: await d.embedFont(StandardFonts.Helvetica), bold: await d.embedFont(StandardFonts.HelveticaBold) });
  const pdf = await pdfjs.getDocument({ data: await d.save(), verbosity: 0, fontExtraProperties: true, standardFontDataUrl: "node_modules/pdfjs-dist/standard_fonts/" }).promise;
  const cut: PictureItem[] = [];
  const draw = async (p: PictureItem) => {
    cut.push(p);
    return { bytes: PNG, ext: "png" as const };
  };
  const made = await pdfToWord(pdf, pdfjs.OPS, draw, { load: async (u) => new Uint8Array(readFileSync(`public${u}`)), ...o });
  return { ...made, cut, word: await readWord(made.bytes) };
}
const text = (p: Para) => p.items.map((i) => (i.t === "text" ? i.text : i.t === "tab" ? "\t" : "")).join("");
const paras = (l: Block[]) => l.filter((b): b is Para => b.t === "p");

it("puts lines back into paragraphs, under a real heading, with a real list", async () => {
  const { word } = await convert((d, { plain, bold }) => {
    const p = d.addPage([595, 842]);
    p.drawText("Opening hours", { x: 72, y: 760, size: 20, font: bold });
    let y = wrap(p, plain, STORY, 72, 725, 451);
    y = wrap(p, plain, STORY, 72, y - 10, 451);
    ["Bring your order number", "Pay by card or cash"].forEach((t, i) => {
      p.drawText(`${i + 1}.`, { x: 72, y: y - 10 - i * 14, size: 11, font: plain });
      p.drawText(t, { x: 90, y: y - 10 - i * 14, size: 11, font: plain });
    });
  });
  const list = paras(word.body).filter((p) => text(p).trim());
  expect(list.map((p) => text(p).trim())).toEqual(["Opening hours", STORY, STORY, "Bring your order number", "Pay by card or cash"]);
  expect(list[0].props.outline).toBe(1);
  expect(list.slice(3).map((p) => p.label?.text)).toEqual(["1.", "2."]);
});

it("makes a table from its lines, with the words in the right cells", async () => {
  const rows = [["Item", "Price"], ["Kopi", "RM 3.50"], ["Roti canai", "RM 2.00"]];
  const { word } = await convert((d, { plain }) => {
    const p = d.addPage([595, 842]);
    wrap(p, plain, STORY, 72, 760, 451);
    rows.forEach((r, i) => r.forEach((t, k) => p.drawText(t, { x: 78 + k * 200, y: 646 - i * 20, size: 11, font: plain })));
    for (let i = 0; i <= 3; i++) p.drawLine({ start: { x: 72, y: 660 - i * 20 }, end: { x: 472, y: 660 - i * 20 }, thickness: 0.5 });
    for (const x of [72, 272, 472]) p.drawLine({ start: { x, y: 660 }, end: { x, y: 600 }, thickness: 0.5 });
  });
  const table = word.body.find((b) => b.t === "table");
  expect(table?.t === "table" && table.rows.map((r) => r.cells.map((c) => paras(c.blocks).map(text).join("").trim()))).toEqual(rows);
});

it("moves the top line and the page number of every page into the header and footer", async () => {
  const { word, pages } = await convert((d, { plain }) => {
    for (let n = 1; n <= 4; n++) {
      const p = d.addPage([595, 842]);
      p.drawText("Shop handbook", { x: 72, y: 806, size: 9, font: plain });
      p.drawText(`Page ${n} of 4`, { x: 270, y: 30, size: 9, font: plain });
      let y = 760;
      for (let k = 0; k < 11; k++) y = wrap(p, plain, `${STORY} Part ${n}.${k}.`, 72, y, 451) - 8;
    }
  });
  const body = paras(word.body).map(text).join("\n");
  expect(pages).toHaveLength(4);
  expect(body).toContain("Part 4.10.");
  expect(body).not.toContain("Shop handbook");
  expect(body).not.toMatch(/Page \d of/);
  const parts = JSON.stringify(word.last);
  expect(parts).toContain("Shop handbook");
});

it("keeps every scanned page as its own picture, and says which pages are scans", async () => {
  const { word, cut, scans } = await convert(async (d) => {
    const jpg = readFileSync("public/samples/receipt.jpg");
    for (let n = 0; n < 3; n++) d.addPage([400, 600]).drawImage(await d.embedJpg(jpg), { x: 0, y: 0, width: 400, height: 600 });
  });
  expect(scans).toEqual([1, 2, 3]);
  expect(cut.map((p) => p.page)).toEqual([1, 2, 3]);
  expect(paras(word.body).filter((p) => p.items.some((i) => i.t === "drawing"))).toHaveLength(3);
});

it("keeps the photo of the cover when the other pages share a background", async () => {
  const { word, cut } = await convert(async (d, { plain }) => {
    const cover = await d.embedJpg(readFileSync("public/samples/receipt.jpg"));
    const back = await d.embedJpg(readFileSync("public/samples/scan.jpg"));
    for (let n = 0; n < 4; n++) {
      const p = d.addPage([595, 842]);
      p.drawImage(n ? back : cover, { x: 0, y: 0, width: 595, height: 842 });
      let y = 760;
      for (let k = 0; k < (n ? 9 : 1); k++) y = wrap(p, plain, `${STORY} Part ${n}.${k}.`, 72, y, 451) - 8;
    }
  });
  // The cover's own, and the one in the header for the rest.
  expect(cut.map((p) => p.page).toSorted()).toEqual([1, 2]);
  expect(paras(word.body)[0].items.some((i) => i.t === "drawing")).toBe(true);
});

it("writes the words read from a scan, without its picture", async () => {
  const words = STORY.split(" ").slice(0, 12);
  const read = new Map([[1, { w: 400, h: 600, words: words.map((s) => ({ s, x: 0, y: 100, w: 0, h: 9 })) }]]);
  // One line, with each word as wide as its letters.
  let x = 40;
  for (const w of read.get(1)!.words) {
    w.x = x;
    w.w = w.s.length * 4.2;
    x += w.w + 0.2;
  }
  const { word, cut, scans } = await convert(async (d) => void d.addPage([400, 600]).drawImage(await d.embedJpg(readFileSync("public/samples/receipt.jpg")), { x: 0, y: 0, width: 400, height: 600 }), { read });
  expect(scans).toEqual([]);
  expect(cut).toEqual([]);
  expect(paras(word.body).map(text).join(" ").trim()).toBe(words.join(" "));
});

it("makes a coloured panel a cell that can be edited, and a design of shapes a picture behind the text", async () => {
  const page = (art: boolean) =>
    convert((d, { plain }) => {
      const p = d.addPage([595, 842]);
      p.drawRectangle({ x: 0, y: 642, width: 595, height: 200, color: rgb(0.1, 0.2, 0.5) });
      if (art) p.drawEllipse({ x: 480, y: 700, xScale: 90, yScale: 60, color: rgb(0.9, 0.4, 0.1) });
      p.drawText("Annual report", { x: 72, y: 740, size: 28, font: plain, color: rgb(1, 1, 1) });
      wrap(p, plain, STORY, 72, 600, 451);
    });
  const flat = await page(false);
  expect(flat.cut).toEqual([]);
  expect(flat.word.body[0]).toMatchObject({ t: "table", rows: [{ cells: [{ back: "1A3380" }] }] });

  const design = await page(true);
  expect(design.cut).toHaveLength(1);
  expect(design.cut[0].only?.size).toBe(2);
  expect(paras(design.word.body).map(text).join("\n")).toContain("Annual report");
});
