/** ui.css 2.16: motion, layout and effect classes, and the Colour shades component. */
import { expect, test, type Page } from "@playwright/test";

const slow = expect.configure({ timeout: 20_000 });
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("Motion: things move, turn and grow on hover, also a part of a card", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components/utilities/motion");
  const cards = page.frameLocator("#hover iframe");
  const up = cards.getByText("Up", { exact: true });
  await up.scrollIntoViewIfNeeded();
  await up.hover();
  await slow.poll(() => up.evaluate((el) => getComputedStyle(el).translate)).toBe("0px -4px");
  await cards.getByText("Larger").hover();
  await expect.poll(() => cards.getByText("Larger").evaluate((el) => getComputedStyle(el).scale)).toBe("1.05");
  await expect.poll(() => up.evaluate((el) => getComputedStyle(el).translate)).toMatch(/^(none|0px)$/);

  const card = page.frameLocator("#group iframe").locator(".group");
  await card.scrollIntoViewIfNeeded();
  await card.getByText("Today's orders").hover();
  await slow.poll(() => card.locator("span").last().evaluate((el) => getComputedStyle(el).translate)).toBe("4px");
  expect(errors).toEqual([]);
});

test("Motion: still for people who ask for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/components/utilities/motion");
  await page.locator("#animations").scrollIntoViewIfNeeded();
  const box = page.frameLocator("#animations iframe").locator(".ui-animate-bounce");
  await slow.poll(() => box.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("Grid: two columns on a phone and four on a tablet", async ({ page }) => {
  await page.goto("/components/utilities/grid-and-space");
  const grid = page.frameLocator('iframe[title="Columns preview"]').locator(".ui-grid-cols-2");
  const columns = () => grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  const width = page.getByRole("group", { name: "Screen width" });
  await slow.poll(columns).toBe(4);
  await width.getByRole("button", { name: "Phone" }).click();
  await expect.poll(columns).toBe(2);
});

test("Effects: a ring keeps the shadow, and grey pictures get their colour back", async ({ page }) => {
  await page.goto("/components/utilities/effects");
  await page.locator("#rings").scrollIntoViewIfNeeded();
  const ring = page.frameLocator("#rings iframe").getByText("Your main colour");
  await slow.poll(() => ring.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("2px");
  expect(await ring.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
  await page.locator("#grey").scrollIntoViewIfNeeded();
  const picture = page.frameLocator("#grey iframe").locator(".ui-grayscale").first();
  const filter = () => picture.evaluate((el) => getComputedStyle(el).filter);
  await slow.poll(filter).toBe("grayscale(1)");
  await picture.hover();
  await expect.poll(filter).toBe("grayscale(0)");
});

test("Colour shades: all six or one, with numbers or without, and one to pick", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components/shades");
  const frame = page.frameLocator('iframe[title="Preview of Colour shades"]');
  const code = page.locator("#playground pre code");
  const choose = (group: string, name: string) => page.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true }).click();
  await slow(frame.locator(".ui-shades-cell")).toHaveCount(66);
  const colour = (name: string) => frame.locator(`[title="${name}"]`).evaluate((el) => getComputedStyle(el).backgroundColor);
  await slow.poll(() => colour("primary-600")).toBe("rgb(79, 70, 229)");
  await choose("Colour", "success");
  await expect(frame.locator(".ui-shades-cell")).toHaveCount(11);
  await choose("Numbers", "Off");
  await expect(frame.locator(".ui-shades-numbers")).toHaveCount(0);
  await choose("Use", "Pick one in a form");
  await choose("Code to show", "Blade");
  await expect(code).toHaveText('<x-ui.shades name="color" label="Colour" colors="success" value="success-600" :numbers="false" />');
  // The arrow keys move to the next shade, as in any group of radio buttons.
  const now = frame.locator(":checked");
  await expect(now).toHaveValue("success-600");
  await now.press("ArrowRight");
  await expect(now).toHaveValue("success-700");
  expect(errors).toEqual([]);
});

test("the new pages fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/components/shades", "/components/utilities/motion", "/components/utilities/grid-and-space", "/components/utilities/effects", "/components/utilities/text"]) {
    await page.goto(path);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});
