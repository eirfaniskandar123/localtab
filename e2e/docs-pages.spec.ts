/** The pages about ui.css: Add ui.css, Using DataTables, Utilities and What's new, in the look of the page of a component. */
import { type Page, expect, test } from "@playwright/test";
import { uiCss } from "../src/lib/ui-theme/css";
import { DEFAULT_UI } from "../src/lib/ui-theme/settings";
import { UTILITY_PAGES } from "../src/lib/ui-theme/utility-pages";
import { RELEASES, UI_RELEASE } from "../src/lib/ui-theme/versions";

const slow = expect.configure({ timeout: 20_000 });
const PAGES = ["install", "datatables", "whats-new", "utilities", ...UTILITY_PAGES.map((p) => `utilities/${p.slug}`)];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const id of PAGES)
  test(`${id}: one title, fits every screen, and "On this page" goes to every part`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/components/${id}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Components" }).locator('[aria-current="page"]')).toHaveCount(1);
    const links = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
    // The frames below the screen get their height when they are near it, so look at the page once.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight) await new Promise((r) => (scrollTo({ top: y, behavior: "instant" }), setTimeout(r, 120)));
    });
    const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThan(1);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of [hrefs[0], hrefs[1], hrefs.at(-1)!]) {
      await links.and(page.locator(`[href="${href}"]`)).click();
      await expect(page.locator(href)).toBeInViewport();
    }
    for (const [width, height] of [[360, 740], [667, 375], [820, 1100], [1279, 800], [1280, 800], [1920, 1000]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => wide(page), `${id} at ${width}`).toBeLessThanOrEqual(0);
      await expect(page.getByRole("navigation", { name: "On this page" })).toBeVisible({ visible: width >= 1280 });
    }
    expect(errors).toEqual([]);
  });

test("Utilities: what you pick is on the element and in the code, and a phone can see the hover too", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/components/utilities/colours");
  const stage = page.locator("#playground");
  const thing = page.frameLocator("#playground iframe").locator("[data-spot] > *");
  const pick = (group: string, name: string) => stage.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true }).click();
  await slow(thing).toHaveClass(/ui-bg-success-100/);
  await pick("Colour", "danger");
  await pick("Shade", "700");
  await expect(thing).toHaveClass(/ui-bg-danger-700 ui-text-white/);
  await expect(stage.locator("pre")).toContainText("ui-bg-danger-700");
  await expect(stage.getByText(/^danger 700 is #[0-9a-f]{6} in this theme\.$/)).toBeVisible();

  await page.goto("/components/utilities/motion");
  await slow(thing).toHaveClass(/hover:-ui-translate-y-2/);
  await pick("Show it", "Pointed at");
  await expect(thing).toHaveClass(/(^| )-ui-translate-y-2/);
  expect(await thing.evaluate((el) => getComputedStyle(el).translate)).toBe("0px -8px");
  // The code is still what you copy.
  await expect(stage.locator("pre")).toContainText("hover:-ui-translate-y-2");
});

test("Using DataTables: the same table without the class and with it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/components/datatables");
  const table = page.frameLocator('iframe[title="Preview of DataTables with ui.css"]');
  const corner = () => table.locator(".page-item.active .page-link").evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  const code = page.locator("#look pre");
  await slow.poll(corner).not.toBe("0px");
  await expect(code).toContainText('class="ui-datatables"');
  await page.getByRole("button", { name: "Without the class" }).click();
  await expect.poll(corner).toBe("0px");
  await expect(code).not.toContainText("ui-datatables");
  await page.getByRole("button", { name: "With ui-datatables" }).click();
  await expect.poll(corner).not.toBe("0px");
});

test("Add ui.css: the steps follow HTML or Blade, and the button at the end has the look", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/components/install");
  const button = page.frameLocator('iframe[title="The button on your page"]').getByRole("button", { name: "It works" });
  // The frame is only there once its place is near the screen.
  await page.getByText("On your page", { exact: true }).scrollIntoViewIfNeeded();
  await slow.poll(() => button.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgb(239, 239, 239)");
  await page.getByRole("button", { name: "Copy the ui.css and ui.js lines" }).click();
  // Windows gives back its own line ends.
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n")).toBe('<link rel="stylesheet" href="css/ui.css">\n<script src="js/ui.js" defer></script>');
  await page.getByRole("group", { name: "Your project uses" }).getByRole("button", { name: "Blade" }).click();
  await page.getByRole("button", { name: "Copy the ui.css and ui.js lines" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("{{ asset('css/ui.css') }}");
  // People who can't add a file get the script itself, and it opens in one go.
  await page.getByText("Can't add a file? Paste the script instead").click();
  await page.getByRole("button", { name: "Copy the script" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^<script>[\s\S]+uiEnhance[\s\S]+<\/script>\s*$/);
});

test("the squares behind a page can lose their box without an error", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components/utilities");
  const canvas = page.locator("canvas.fp-ground");
  await expect(canvas).toHaveAttribute("data-dark", "false");
  const show = (display: string) => canvas.evaluate((el, d) => new Promise((r) => ((el.parentElement!.style.display = d), requestAnimationFrame(() => requestAnimationFrame(r)))), display);
  await show("none");
  await show("");
  await expect(canvas).toBeVisible();
  expect(errors).toEqual([]);
});

test("What's new: your own older ui.css has its place in the list, and gets updated", async ({ page }) => {
  await page.goto("/components/whats-new");
  for (const r of RELEASES) await expect(page.locator(`#v${r.version.replaceAll(".", "-")}`)).toHaveCount(1);
  const old = uiCss({ ...DEFAULT_UI, name: "Teal shop" }).replace(/version \d+\.\d+\.\d+/, "version 2.9.0").replace(/--ui-version: \d+/, "--ui-version: 10");
  await page.getByLabel("Open a ui.css file").setInputFiles({ name: "ui.css", mimeType: "text/css", buffer: Buffer.from(old) });
  await expect(page.getByRole("status").filter({ hasText: "Your ui.css (Teal shop) is 2.9." })).toBeVisible();
  const here = page.getByText("Everything above this line is new to it.");
  await expect(here).toHaveCount(1);
  const y = (id: string) => page.locator(id).evaluate((el) => el.getBoundingClientRect().top);
  const at = await here.evaluate((el) => el.getBoundingClientRect().top);
  expect(await y("#v2-10-0")).toBeLessThan(at);
  expect(await y("#v2-9-0")).toBeGreaterThan(at);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download the updated ui.css" }).click()]);
  expect(download.suggestedFilename()).toBe("ui.css");
  await expect(here).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "up to date" })).toContainText(UI_RELEASE);
});
