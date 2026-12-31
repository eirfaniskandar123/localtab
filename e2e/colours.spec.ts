/** The colour library: point at a colour to see its code, click or tap to copy it. */
import { expect, test, type Page } from "@playwright/test";

const slow = expect.configure({ timeout: 20_000 });
const cell = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^Copy ${name}, `) });
const copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("every colour has 11 shades, and pointing at one shows its name and code", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/colors");
  await expect(page.getByRole("heading", { level: 1, name: "Colour library" })).toBeVisible();
  // Six of the theme, 18 colours and four greys.
  await expect(page.getByRole("toolbar")).toHaveCount(28);
  await expect(page.getByRole("toolbar", { name: "Teal shades" }).getByRole("button")).toHaveCount(11);
  await expect(page.locator(".cl-now")).toHaveCount(0);

  await cell(page, "teal-600").hover();
  const now = page.locator(".cl-now");
  await slow(now).toContainText("teal-600");
  const code = await now.locator("code").innerText();
  expect(code).toMatch(/^#[0-9a-f]{6}$/);
  // The strip shows the same colour as the code.
  expect(await cell(page, "teal-600").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(`rgb(${[1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16)).join(", ")})`);
  await cell(page, "teal-600").click();
  await expect(now).toContainText("Copied");
  await expect(page.getByRole("status").filter({ hasText: `Copied ${code}.` })).toBeAttached();
  expect(await copied(page)).toBe(code);
  // At both ends the code stays inside the strip.
  for (const end of ["rose-50", "rose-950"]) {
    await cell(page, end).hover();
    await expect(now).toContainText(end);
    await page.waitForTimeout(350);
    const [a, b] = await Promise.all([now, page.getByRole("toolbar", { name: "Rose shades" })].map((l) => l.boundingBox()));
    expect(a!.x).toBeGreaterThanOrEqual(b!.x - 1);
    expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x + b!.width + 1);
  }
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(now).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the kind of code is remembered, and a whole colour copies as CSS variables", async ({ page }) => {
  await page.goto("/colors");
  const kinds = page.getByRole("group", { name: "Code to copy" });
  for (const [kind, like] of [["RGB", /^rgb\(\d+, \d+, \d+\)$/], ["HSL", /^hsl\(\d+, \d+%, \d+%\)$/], ["OKLCH", /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/]] as const) {
    await kinds.getByRole("button", { name: kind }).click();
    await cell(page, "sky-500").click();
    await expect.poll(() => copied(page)).toMatch(like);
    // The longest code fits in its box.
    expect(await page.locator(".cl-now code").evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth - 26 + 1)).toBe(true);
  }
  await page.reload();
  await expect(kinds.getByRole("button", { name: "OKLCH" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Copy all 11 shades of Sky as CSS variables" }).click();
  await expect.poll(() => copied(page)).toMatch(/^--sky-50: oklch\(/);
  expect((await copied(page)).split("\n")).toHaveLength(11);
});

test("with the keyboard: one stop per colour, and the arrow keys go along its shades", async ({ page }) => {
  await page.goto("/colors");
  await page.getByRole("button", { name: "Copy all 11 shades of Red as CSS variables" }).focus();
  await page.keyboard.press("Tab");
  await expect(cell(page, "red-500")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(cell(page, "red-600")).toBeFocused();
  await expect(page.locator(".cl-now")).toContainText("red-600");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.locator(".cl-now")).toContainText("Copied");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Copy all 11 shades of Orange as CSS variables" })).toBeFocused();
});

test("your own theme comes first when the site shows it", async ({ page }) => {
  await page.goto("/theme-builder");
  await page.evaluate(() => sessionStorage.setItem("purpletab:ui-shown-theme", JSON.stringify({ settings: { colors: { primary: "#0f766e" }, extraColors: [{ name: "accent", hex: "#db2777" }] }, on: true, version: 17 })));
  await page.goto("/colors");
  await expect(page.getByRole("heading", { name: "Your theme" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Copy primary-\d+, #0f766e$/ })).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "accent shades" })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  test("a tap copies, and the code shows above the finger", async ({ page }) => {
    await page.goto("/colors");
    await expect(page.getByText("Tap a colour to copy its code.")).toBeVisible();
    await expect(page.getByText("Point at a colour")).toBeHidden();
    const shade = cell(page, "green-900");
    await shade.scrollIntoViewIfNeeded();
    await shade.tap();
    const now = page.locator(".cl-now");
    await expect(now).toContainText("Copied");
    await page.waitForTimeout(350);
    const [a, b] = await Promise.all([now, shade].map((l) => l.boundingBox()));
    expect(a!.y + a!.height).toBeLessThanOrEqual(b!.y);
    expect(await copied(page)).toMatch(/^#[0-9a-f]{6}$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
