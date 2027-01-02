import { expect, type Page, test } from "@playwright/test";
import { watchErrors } from "./helpers";

/** Pasting a copied picture, with the keys and with the "Paste picture" button. */

const PASTE = { name: "Paste picture" };

/** Puts a picture on the clipboard, the way "Copy image" does. */
const copyPicture = (page: Page) =>
  page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 333;
    c.height = 222;
    c.getContext("2d")!.fillRect(20, 20, 100, 100);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  });

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

for (const [tool, box] of [["n", "textarea"], ["t", "input"]]) {
  test(`a picture can be pasted while a ${box} on the screenshot has the cursor`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/annotate-screenshot");
    await page.getByRole("button", { name: "Try a sample screenshot" }).click();
    await copyPicture(page);
    await page.keyboard.press(tool);
    const svg = (await page.locator("svg [data-mark]").first().evaluate((g) => (g as SVGElement).ownerSVGElement!.getBoundingClientRect().toJSON())) as DOMRect;
    await page.mouse.click(svg.x + svg.width * 0.5, svg.y + svg.height * 0.8);
    await expect(page.locator(`${box}:focus`)).toHaveCount(1);
    await page.keyboard.press("Control+V");
    await expect(page.getByText(/: 333 × 222 pixels/)).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("Paste picture brings in a copied picture, before and after one is open", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/annotate-screenshot");
  await copyPicture(page);
  await page.getByRole("button", PASTE).click();
  await expect(page.getByText(/: 333 × 222 pixels/)).toBeVisible();
  await page.getByRole("button", PASTE).click();
  await expect(page.getByText(/: 333 × 222 pixels/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("Paste picture says so when there's only text to paste", async ({ page }) => {
  await page.goto("/compress-image");
  await page.evaluate(() => navigator.clipboard.writeText("hello"));
  await page.getByRole("button", PASTE).click();
  await expect(page.getByText(/There's no picture to paste/)).toBeVisible();
});

test("Paste picture says so when the browser won't allow it", async ({ page }) => {
  await page.goto("/compress-image");
  await page.evaluate(() => {
    navigator.clipboard.read = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await page.getByRole("button", PASTE).click();
  await expect(page.getByText(/Your browser didn't allow pasting/)).toBeVisible();
});

test("tools that don't take a copied picture have no paste button", async ({ page }) => {
  for (const path of ["/merge-pdf", "/heic-to-jpg", "/file-hash"]) {
    await page.goto(path);
    await expect(page.locator(".dropzone").first(), path).toBeVisible();
    await expect(page.getByRole("button", PASTE), path).toHaveCount(0);
  }
});

for (const [width, height] of [[1440, 900], [360, 740], [667, 375]]) {
  test(`the button sits in the folder at ${width} px: it pastes, and the rest still opens the file picker`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/compress-image");
    const paste = page.getByRole("button", PASTE);
    await expect(paste).toBeVisible();
    await copyPicture(page);
    await paste.scrollIntoViewIfNeeded();
    const b = (await paste.boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(32);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(width);
    // Beside the button the folder is still the "choose" button.
    const stage = (await page.locator(".tf-stage").boundingBox())!;
    const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.mouse.click(stage.x + stage.width * 0.06, b.y + b.height / 2)]);
    expect(picker.isMultiple()).toBe(true);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.getByText("1 image", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}
