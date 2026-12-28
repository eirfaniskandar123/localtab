import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { docx, head, para, picture, table } from "../src/lib/word/test-docx";
import { watchErrors } from "./helpers";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const wordFile = async (name: string, body: string, o?: Parameters<typeof docx>[1]) => ({ name, mimeType: DOCX, buffer: Buffer.from(await docx(body, o)) });
const BREAK = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

test("Word to PDF: shows the pages, keeps the ones you type, and puts several files in a ZIP", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/word-to-pdf");
  const letter = await wordFile("Letter to Aisyah.docx", head("Order") + para("Hello Aisyah 👋") + BREAK + table([["Kopi", "RM 12.50"]]) + BREAK + para("Thank you"));
  await page.locator('input[type="file"]').first().setInputFiles([letter, { name: "old.doc", mimeType: "application/msword", buffer: Buffer.from("x") }]);
  await expect(page.getByText("old.doc: save it as .docx")).toBeVisible();
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.getByText("3 pages")).toBeVisible({ timeout: 30_000 });
  await expect(preview.getByText(/drawn as a sharp picture/)).toBeVisible();

  await preview.getByRole("button", { name: "Open page 2" }).click();
  await expect(page.getByRole("dialog").getByRole("img", { name: "Page 2" })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Some pages" }).click();
  await page.getByLabel("Pages to keep").fill("1, 9");
  await expect(page.getByText(/This file has 3 pages/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeDisabled();
  await page.getByLabel("Pages to keep").fill("1, 3");
  const [one] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PDF" }).click()]);
  expect(one.suggestedFilename()).toBe("Letter to Aisyah.pdf");
  expect((await PDFDocument.load(readFileSync(await one.path()))).getPageCount()).toBe(2);

  await page.getByRole("button", { name: "Back to the pages" }).click();
  await page.locator('input[type="file"]').first().setInputFiles([await wordFile("Notes.docx", para("Second file"))]);
  const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download 2 PDFs" }).click()]);
  expect(Object.keys((await JSZip.loadAsync(readFileSync(await zip.path()))).files).sort()).toEqual(["Letter to Aisyah.pdf", "Notes.pdf"]);
  expect(errors).toEqual([]);
});

test("Word to text: plain text, Markdown and HTML", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/word-to-text");
  await page.locator('input[type="file"]').first().setInputFiles([await wordFile("Menu.docx", head("Menu") + table([["Kopi", "RM 3"]]))]);
  const box = page.getByLabel("Text from the Word file");
  await expect(box).toHaveValue("Menu\n\nKopi\tRM 3");
  await page.getByRole("button", { name: "Markdown" }).click();
  await expect(box).toHaveValue(/^# Menu\n\n\| Kopi \| RM 3 \|/);
  await page.getByRole("button", { name: "HTML", exact: true }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download .html" }).click()]);
  expect(dl.suggestedFilename()).toBe("Menu.html");
  expect(readFileSync(await dl.path(), "utf8")).toContain("<h1>Menu</h1>");
  expect(errors).toEqual([]);
});

test("Pictures from Word: shows them and saves the picked ones", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/pictures-from-word");
  const png = await page.evaluate(async () => {
    const c = Object.assign(document.createElement("canvas"), { width: 60, height: 40 });
    c.getContext("2d")!.fillRect(0, 0, 30, 40);
    return c.toDataURL("image/png").split(",")[1];
  });
  const extra = { "word/media/unused.png": Uint8Array.from(Buffer.from(png, "base64")) };
  await page.locator('input[type="file"]').first().setInputFiles([await wordFile("Brochure.docx", picture() + para("Hi"), { extra })]);
  await expect(page.getByRole("button", { name: "Picture 1.png: The shop’s logo" })).toHaveAttribute("aria-pressed", "true");
  const left = page.getByRole("button", { name: "Picture 2.png", exact: true });
  await expect(left).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText(/60 × 40 .* Not on a page/)).toBeVisible();
  await left.click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download 2 pictures" }).click()]);
  expect(dl.suggestedFilename()).toBe("Brochure pictures.zip");
  expect(Object.keys((await JSZip.loadAsync(readFileSync(await dl.path()))).files)).toEqual(["Picture 1.png", "Picture 2.png"]);
  expect(errors).toEqual([]);
});
