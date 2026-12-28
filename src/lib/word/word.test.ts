import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { drawWord } from "./draw";
import { Fonts } from "./fonts";
import { layoutWord, type Op } from "./layout";
import { openPackage } from "./package";
import { readWord } from "./read";
import { docx, head, item, para, picture, run, table } from "./test-docx";
import { wordPictures } from "./pictures";
import { wordToText } from "./text";
import { texts } from "./tokens";

const fetcher = async (url: string) => new Uint8Array(readFileSync(`public${url}`));

async function plan(body: string, o?: Parameters<typeof docx>[1]) {
  const doc = await readWord(await docx(body, o));
  const fonts = new Fonts(doc.fontKinds);
  await fonts.prepare(texts(doc), fetcher);
  return { doc, fonts, pages: layoutWord(doc, fonts).pages };
}
const words = (ops: Op[]) => ops.flatMap((o) => (o.k === "text" ? [o] : []));
const lines = (ops: Op[]) => {
  const by = new Map<number, string>();
  for (const t of words(ops)) by.set(Math.round(t.y), (by.get(Math.round(t.y)) ?? "") + t.text);
  return [...by].sort((a, b) => a[0] - b[0]).map((l) => l[1]);
};

describe("laying out a Word file", () => {
  it("numbers lists, draws bullets and keeps headings as headings", async () => {
    const { pages } = await plan(head("Plan") + item("First") + item("Second") + item("A point", 2));
    const l = lines(pages[0].ops);
    expect(l[0]).toBe("Plan");
    expect(l[1]).toMatch(/^1\.\s*First$/);
    expect(l[2]).toMatch(/^2\.\s*Second$/);
    expect(l[3]).toMatch(/^•\s*A point$/);
    expect(pages[0].ops.find((o) => o.k === "heading")).toMatchObject({ level: 1, text: "Plan" });
  });

  it("starts a page at a page break, and when the text is full", async () => {
    const broken = await plan(`${para("One")}<w:p><w:r><w:br w:type="page"/></w:r></w:p>${para("Two")}`);
    expect(broken.pages).toHaveLength(2);
    expect(lines(broken.pages[1].ops).join(" ")).toContain("Two");
    const long = await plan(Array.from({ length: 80 }, (_, i) => para(`Line ${i + 1}`)).join(""));
    // 22.5 points a line on 697.9 points of A4, as Word fits them.
    expect(long.pages).toHaveLength(3);
    expect(lines(long.pages[1].ops)[0]).toBe("Line 32");
  });

  it("keeps a heading on its new page when it asks for a page break, away from the text before it", async () => {
    const { pages } = await plan(`${head("Part one")}${para("Text")}${head("End of part one")}<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:pageBreakBefore/></w:pPr>${run("Part two")}</w:p>${para("More")}`);
    expect(pages.map((p) => lines(p.ops))).toEqual([["Part one", "Text", "End of part one"], ["Part two", "More"]]);
  });

  it("draws the line between two rows once", async () => {
    const { pages } = await plan(table([["a", "b"], ["c", "d"]]));
    const across = pages[0].ops.filter((o) => o.k === "line" && Math.abs(o.dy) < 0.01);
    expect(new Set(across.map((o) => (o.k === "line" ? `${Math.round(o.x)},${Math.round(o.y)}` : ""))).size).toBe(across.length);
    expect(new Set(across.map((o) => (o.k === "line" ? Math.round(o.y) : 0))).size).toBe(3);
  });

  it("leaves deleted text out and says the file has tracked changes", async () => {
    const { doc, pages } = await plan(`<w:p>${run("We pay ")}<w:del w:id="1" w:author="A"><w:r><w:delText>RM 10</w:delText></w:r></w:del><w:ins w:id="2" w:author="A">${run("RM 12")}</w:ins></w:p>`);
    expect(lines(pages[0].ops)).toEqual(["We pay RM 12"]);
    expect(doc.tracked).toBe(true);
  });

  it("says what is wrong with an old or locked file", async () => {
    await expect(openPackage(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).rejects.toThrow(/older \.doc file/);
    await expect(openPackage(new TextEncoder().encode("hello"))).rejects.toThrow(/doesn’t open/);
  });
});

describe("the PDF", () => {
  it("has text that can be copied, links, bookmarks and pictures", async () => {
    const link = `<w:p><w:hyperlink r:id="rId20">${run("our shop")}</w:hyperlink></w:p>`;
    const { doc, fonts, pages } = await plan(head("Prices") + para("Kopi Aisyah – RM 12.50", "", "<w:b/>") + link + picture() + head("Terms"), { rels: { rId20: ["hyperlink", "https://example.com/shop"] } });
    const bytes = await drawWord(doc, pages, fonts);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.catalog.has((await import("pdf-lib")).PDFName.of("Outlines"))).toBe(true);
    const read = await getDocument({ data: bytes, verbosity: 0 }).promise;
    const page = await read.getPage(1);
    const text = (await page.getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join(" ").replace(/\s+/g, " ");
    expect(text).toContain("Kopi Aisyah – RM 12.50");
    expect((await page.getAnnotations()).map((a) => a.url)).toEqual(["https://example.com/shop"]);
    expect((await read.getOutline()).map((o) => o.title)).toEqual(["Prices", "Terms"]);
  });
});

describe("Word to text", () => {
  const body =
    head("Order & terms") +
    `<w:p>${run("Pay ")}${run("RM 12.50 ", "<w:b/>")}${run("by ")}<w:hyperlink r:id="rId20">${run("card")}</w:hyperlink></w:p>` +
    item("First") +
    item("Second") +
    item("A point", 2) +
    para("1. Not a list") +
    table([["Item", "Price"], ["Kopi | teh", "RM 3"]]);
  const rels = { rels: { rId20: ["hyperlink", "https://example.com/pay"] as [string, string] } };
  const as = async (format: "plain" | "md" | "html") => wordToText(await readWord(await docx(body, rels)), { format, edges: false, notes: true });

  it("writes plain text with tabs between the cells", async () => {
    expect(await as("plain")).toBe("Order & terms\n\nPay RM 12.50 by card\n\n1. First\n2. Second\n• A point\n\n1. Not a list\n\nItem\tPrice\nKopi | teh\tRM 3");
  });
  it("writes Markdown that means the same", async () => {
    expect(await as("md")).toBe(
      "# Order & terms\n\nPay **RM 12.50** by [card](https://example.com/pay)\n\n1. First\n2. Second\n- A point\n\n1\\. Not a list\n\n| Item | Price |\n| --- | --- |\n| Kopi \\| teh | RM 3 |".replace("1\\. Not", "1\\. Not"),
    );
  });
  it("writes clean HTML", async () => {
    const html = await as("html");
    expect(html).toContain("<h1>Order &amp; terms</h1>");
    expect(html).toContain('Pay <strong>RM 12.50</strong> by <a href="https://example.com/pay">card</a>');
    expect(html.replace(/\n/g, "")).toContain("<ol><li>First</li><li>Second</li></ol><ul><li>A point</li></ul>");
    expect(html).not.toMatch(/style=|class="Mso/);
  });
});

describe("Pictures from Word", () => {
  it("lists the pictures with their words, and marks the ones no page shows", async () => {
    const list = await wordPictures(await docx(picture(), { extra: { "word/media/old.jpg": new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]) } }));
    expect(list.map((p) => [p.name, p.mime, p.where, p.alt])).toEqual([
      ["Picture 1.png", "image/png", "body", "The shop’s logo"],
      ["Picture 2.jpg", "image/jpeg", "unused", undefined],
    ]);
  });
});
