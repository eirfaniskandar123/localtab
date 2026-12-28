import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { PDFDocument, type PDFFont, type PDFPage, StandardFonts } from "pdf-lib";
import { watchErrors } from "./helpers";

const STORY =
  "The shop opens at eight every morning and closes at six in the evening. On Fridays it closes for an hour at noon. Customers who order before ten get their parcels on the same day, and all other parcels leave with the first van of the next morning.";

function wrap(page: PDFPage, font: PDFFont, text: string, y: number) {
  let line = "";
  for (const w of text.split(" ")) {
    if (font.widthOfTextAtSize(`${line} ${w}`.trim(), 11) > 451) {
      page.drawText(line, { x: 72, y, size: 11, font });
      y -= 14;
      line = w;
    } else line = `${line} ${w}`.trim();
  }
  page.drawText(line, { x: 72, y, size: 11, font });
}
async function pdf(pages: number, scan?: number) {
  const d = await PDFDocument.create();
  const [plain, bold] = [await d.embedFont(StandardFonts.Helvetica), await d.embedFont(StandardFonts.HelveticaBold)];
  for (let n = 1; n <= pages; n++) {
    const p = d.addPage([595, 842]);
    p.drawText(`Chapter ${n}`, { x: 72, y: 760, size: 20, font: bold });
    wrap(p, plain, STORY, 725);
  }
  if (scan) d.addPage([400, 600]).drawImage(await d.embedJpg(readFileSync("public/samples/scan.jpg")), { x: 0, y: 0, width: 400, height: 600 });
  return Buffer.from(await d.save());
}
const xmlOf = async (path: string) => (await JSZip.loadAsync(readFileSync(path))).file("word/document.xml")!.async("string");
const textOf = (xml: string) => [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((p) => [...p[0].matchAll(/<w:t[^>]*>([^<]*)/g)].map((t) => t[1]).join("")).filter(Boolean);

test("PDF to Word: whole paragraphs, picked pages, and a look at both files", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/pdf-to-word");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "Handbook.pdf", mimeType: "application/pdf", buffer: await pdf(3) });
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.getByText("3 pages")).toBeVisible({ timeout: 30_000 });
  await preview.getByRole("button", { name: "Open page 2" }).click();
  await expect(page.getByRole("dialog").getByRole("img", { name: "Page 2" })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Close" }).click();
  await preview.getByRole("button", { name: "Your PDF" }).click();
  await expect(preview.getByRole("button", { name: "Open page 3" })).toBeVisible();

  const save = page.getByRole("button", { name: "Download Word file" });
  await page.getByRole("button", { name: "Some pages" }).click();
  await page.getByLabel("Pages to turn into Word").fill("2, 9");
  await expect(page.getByText(/This PDF has 3 pages/)).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByLabel("Pages to turn into Word").fill("3, 1");
  await preview.getByRole("button", { name: "Word file" }).click();
  await expect(preview.getByText("2 pages")).toBeVisible({ timeout: 20_000 });
  const [file] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(file.suggestedFilename()).toBe("Handbook.docx");
  expect(textOf(await xmlOf(await file.path()))).toEqual(["Chapter 3", STORY, "Chapter 1", STORY]);
  await expect(page.getByText("Done. Your Word file is ready.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("PDF to Word: a scanned page stays a picture until its words are read", async ({ page }) => {
  test.setTimeout(150_000);
  const errors = watchErrors(page);
  await page.goto("/pdf-to-word");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "Mixed.pdf", mimeType: "application/pdf", buffer: await pdf(1, 1) });
  await expect(page.getByText(/Page 2 is a scan, so it stays a picture/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Read the words" }).click();
  await expect(page.getByText(/Some words were read from a scan/)).toBeVisible({ timeout: 120_000 });
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Word file" }).click()]);
  const xml = await xmlOf(await file.path());
  expect(textOf(xml).slice(0, 2)).toEqual(["Chapter 1", STORY]);
  expect(textOf(xml).length).toBeGreaterThan(4);
  expect(xml).not.toContain("<w:drawing>");
  expect(errors).toEqual([]);
});
