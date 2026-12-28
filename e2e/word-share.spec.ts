import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { docx, head, para, table } from "../src/lib/word/test-docx";
import { watchErrors } from "./helpers";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const wordFile = async (name: string, body: string) => ({ name, mimeType: DOCX, buffer: Buffer.from(await docx(body)) });
const xmlOf = async (path: string) => (await JSZip.loadAsync(readFileSync(path))).file("word/document.xml")!.async("string");
const BY = 'w:id="5" w:author="Mira Tan" w:date="2026-01-02T03:04:05Z"';
const EDITED = `<w:p><w:r><w:t xml:space="preserve">The price is </w:t></w:r><w:del ${BY}><w:r><w:delText>RM 900</w:delText></w:r></w:del><w:ins ${BY}><w:r><w:t>RM 750</w:t></w:r></w:ins></w:p>`;
const HIDDEN = '<w:p><w:r><w:t xml:space="preserve">Call me. </w:t></w:r><w:r><w:rPr><w:vanish/></w:rPr><w:t>Lowest price is RM 600</w:t></w:r></w:p>';

test("Clean a Word file: shows what it found and takes out what you pick", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/clean-word");
  await page.locator('input[type="file"]').first().setInputFiles([await wordFile("Offer.docx", EDITED + HIDDEN)]);
  const found = page.getByRole("region", { name: "What the file says" });
  await expect(found.getByText("Tracked changes")).toBeVisible({ timeout: 20_000 });
  await expect(found.getByText(/By Mira Tan/)).toBeVisible();
  await expect(found.getByText("Lowest price is RM 600")).toBeVisible();

  // Hidden text only goes when you say so.
  const save = page.getByRole("button", { name: "Download clean file" });
  const [one] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(one.suggestedFilename()).toBe("Offer-clean.docx");
  const xml = await xmlOf(await one.path());
  expect(xml).not.toMatch(/Mira|RM 900|w:ins|w:del/);
  expect(xml).toContain("RM 750");
  expect(xml).toContain("Lowest price");

  await page.getByRole("button", { name: "Back to the list" }).click();
  await found.getByRole("switch", { name: "Hidden text" }).click();
  const [two] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(await xmlOf(await two.path())).not.toContain("Lowest price");

  await page.getByRole("button", { name: "Back to the list" }).click();
  await page.locator('input[type="file"]').first().setInputFiles([await wordFile("Notes.docx", EDITED)]);
  const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download 2 clean files" }).click()]);
  expect(Object.keys((await JSZip.loadAsync(readFileSync(await zip.path()))).files).sort()).toEqual(["Notes-clean.docx", "Offer-clean.docx"]);
  expect(errors).toEqual([]);
});

test("Compare Word files: marks new, changed and moved text, and folds the rest", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/compare-word");
  const same = Array.from({ length: 8 }, (_, i) => para(`Clause ${i + 1} stays as it was agreed.`)).join("");
  const moved = para("Notices are sent by email to both sides.");
  const before = await wordFile("Contract v1.docx", head("Payment") + para("The buyer pays within 30 days.") + moved + same + table([["Kopi", "RM 3"]]));
  const after = await wordFile("Contract v2.docx", head("Payment") + para("The buyer pays within 14 days.") + same + table([["Kopi", "RM 4"]]) + moved);
  await page.locator('input[type="file"]').first().setInputFiles([before]);
  await expect(page.getByText("Now drop the other version")).toBeVisible();
  await page.locator('input[type="file"]').first().setInputFiles([after]);

  const out = page.getByRole("region", { name: "Differences" });
  await expect(out.getByText("2 changed")).toBeVisible({ timeout: 20_000 });
  await expect(out.getByText("1 moved")).toBeVisible();
  await expect(out.locator("del", { hasText: "30" })).toBeVisible();
  await expect(out.locator("ins", { hasText: "14" })).toBeVisible();
  await expect(out.getByText("Moved here")).toBeVisible();
  await expect(out.getByText("Clause 4 stays")).toHaveCount(0);
  await out.getByRole("button", { name: /Show \d paragraphs that are the same/ }).click();
  await expect(out.getByText("Clause 4 stays").first()).toBeVisible();
  await out.getByRole("button", { name: "Next change" }).click();
  await expect(out.getByText("1 of 4")).toBeVisible();

  await page.getByRole("button", { name: "Swap before and after" }).click();
  await expect(out.locator("ins", { hasText: "30" })).toBeVisible();
  await out.getByRole("button", { name: "In one text" }).click();
  await expect(out.locator("del", { hasText: "14" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Merge Word files: joins them in your order and shows the pages", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/merge-word");
  const input = page.locator('input[type="file"]').first();
  await input.setInputFiles([await wordFile("Cover.docx", head("Cover") + para("Made for the board."))]);
  await expect(page.getByText("Add one more file to merge.")).toBeVisible({ timeout: 20_000 });
  const save = page.getByRole("button", { name: "Download Word file" });
  await expect(save).toBeDisabled();
  await input.setInputFiles([await wordFile("Costs.docx", head("Costs") + table([["Rent", "RM 900"]])), await wordFile("Plan.docx", head("Plan") + para("Open in March."))]);
  const view = page.getByRole("region", { name: "Preview" });
  await expect(view.getByText("3 pages")).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Move Plan.docx up" }).click();
  await expect(page.getByRole("list").filter({ hasText: "Costs.docx" }).getByRole("listitem").nth(1)).toContainText("Plan.docx");
  await page.getByRole("button", { name: "Right after" }).click();
  await expect(view.getByText("1 page", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(save).toBeEnabled();
  const [file] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(file.suggestedFilename()).toBe("Cover-merged.docx");
  const said = (await xmlOf(await file.path())).replace(/<[^>]+>/g, " ");
  expect(said).toMatch(/Made for the board[^]*Open in March[^]*RM 900/);
  await page.getByRole("button", { name: "Back to the files" }).click();
  await expect(view.getByText("1 page", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
