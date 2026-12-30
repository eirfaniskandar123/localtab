import { expect, type Page, test } from "@playwright/test";
import { watchErrors } from "./helpers";

const card = (page: Page) => page.frameLocator('iframe[title="The card this code makes"]');
const code = (page: Page) => page.getByTestId("opening-code");

test("Bootstrap+: the classes go in one at a time, and the card changes with them", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/bootstrap");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Give Bootstrap your own look.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(code(page)).toContainText('class="ui-btn ui-btn-outline"', { timeout: 20_000 });
  await expect(card(page).getByRole("button", { name: "Edit" })).toHaveClass("ui-btn ui-btn-outline");
  // Again from the start: the code and the card go back to plain Bootstrap together.
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(code(page)).not.toContainText("ui-btn-outline");
  await expect(card(page).getByRole("button", { name: "Edit" })).not.toHaveClass(/ui-btn-outline/);
  await expect(card(page).getByRole("button", { name: "Edit" })).toHaveClass("ui-btn ui-btn-outline", { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("Bootstrap+: a look changes every example and leaves the code alone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/bootstrap");
  const button = card(page).getByRole("button", { name: "Track order" });
  await expect(button).toHaveCSS("background-color", "rgb(79, 70, 229)", { timeout: 20_000 });
  const before = await code(page).textContent();
  await page.getByRole("group", { name: /^Look of the examples/ }).getByRole("button", { name: "Forest" }).click();
  await expect(button).toHaveCSS("background-color", "rgb(21, 128, 61)");
  expect(await code(page).textContent()).toBe(before);
  const dark = page.frameLocator('iframe[title="A report card in light or dark"]');
  await page.getByRole("group", { name: "Light or dark" }).scrollIntoViewIfNeeded();
  await expect(dark.getByRole("button", { name: "Open report" })).toHaveCSS("background-color", "rgb(21, 128, 61)");
  await expect(dark.locator("html")).toHaveAttribute("data-bs-theme", "dark");
  await page.getByRole("group", { name: "Light or dark" }).getByRole("button", { name: "Light" }).click();
  await expect(dark.locator("html")).toHaveAttribute("data-bs-theme", "light");
  await expect(page.getByText('<html data-bs-theme="light">')).toBeVisible();
});

test("Bootstrap+: the screen sizes, the fields, the chart and the table work", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/bootstrap");
  const orders = page.frameLocator('iframe[title="An orders page at the chosen width"]');
  const width = page.getByRole("group", { name: "Screen width" });
  await width.scrollIntoViewIfNeeded();
  const tops = async () => new Set(await orders.locator(".ui-card").evaluateAll((all) => all.map((c) => Math.round(c.getBoundingClientRect().top)))).size;
  await expect.poll(tops, { timeout: 20_000 }).toBe(2);
  await width.getByRole("button", { name: "Phone" }).click();
  await expect.poll(tops).toBe(4);
  await width.getByRole("button", { name: "Desktop" }).click();
  await expect.poll(tops).toBe(1);

  const form = page.frameLocator('iframe[title="A form with a date, a status and a price"]');
  await page.getByRole("heading", { name: "Fields that match" }).scrollIntoViewIfNeeded();
  await form.getByRole("button", { name: /Status|Pending/ }).first().click();
  await form.getByRole("option", { name: "Refunded" }).click();
  await expect(form.locator("#status")).toHaveValue("refunded");

  const chart = page.frameLocator('iframe[title="Orders by day"]');
  const show = page.getByRole("group", { name: "Show", exact: true });
  await show.scrollIntoViewIfNeeded();
  await expect(chart.locator("svg").first()).toBeVisible();
  await show.getByRole("button", { name: "The table you write" }).click();
  await expect(chart.getByRole("cell", { name: "88" })).toBeVisible();
  await expect(chart.locator("svg")).toHaveCount(0);

  const table = page.frameLocator('iframe[title="A table of orders with search, filters and pages"]');
  await page.getByRole("heading", { name: "A table for admin pages" }).scrollIntoViewIfNeeded();
  // It filters while you type and as you tick, and one link brings every row back.
  await table.getByRole("searchbox", { name: "Search orders" }).fill("Aisyah");
  await expect(table.getByText("of 1 orders")).toBeVisible();
  await table.getByRole("searchbox", { name: "Search orders" }).fill("");
  await table.locator("summary", { hasText: "Status" }).click();
  await table.getByLabel("Pending", { exact: true }).check();
  await expect(table.getByText("of 12 orders")).toHaveCount(0);
  await table.getByRole("button", { name: "Clear filters" }).click();
  await expect(table.getByText("Showing 1–5 of 12 orders")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Bootstrap+: icons change weight, size and colour, copy their code, and search opens the Icons page", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/bootstrap");
  const part = page.getByRole("region", { name: "Icons that belong with it" });
  await part.getByRole("button", { name: "truck" }).click();
  // The HTML and Blade code draw nothing without the icon file, so the page says so and leads to it.
  const make = part.getByRole("link", { name: "Make your icon file" });
  await expect(make).toHaveAttribute("href", "/icons?add=truck");
  await part.getByRole("group", { name: "Weight" }).getByRole("button", { name: "Bold" }).click();
  await part.getByRole("group", { name: "Colour" }).getByRole("button", { name: "Danger" }).click();
  await part.getByRole("slider", { name: "Size" }).press("ArrowRight");
  await part.getByRole("group", { name: "Code for the icon" }).getByRole("button", { name: "Blade" }).click();
  await expect(make).toHaveAttribute("href", "/icons#truck-bold");
  await part.getByRole("button", { name: "Copy the icon's code" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('<x-ui.icon name="truck-bold" size="26" color="danger" />');
  await part.getByRole("group", { name: "Code for the icon" }).getByRole("button", { name: "SVG" }).click();
  await expect(make).toHaveCount(0);
  await part.getByRole("searchbox").fill("invoice");
  await part.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/\/icons#/);
  await expect(page.getByPlaceholder(/^Search/).last()).toHaveValue("invoice");
});

test("Bootstrap+: each part shows itself at work once, and a press ends the show", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/bootstrap");
  const looks = page.getByRole("group", { name: /^Look of the examples/ });
  // Skip goes straight to the finished card, in the first look.
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(code(page)).toContainText('class="ui-btn ui-btn-outline"');
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
  await page.getByRole("button", { name: "Play again" }).click();
  // The finished card tries on two looks and goes back to the first.
  await expect(looks.getByRole("button", { name: "Purple" })).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
  await expect(looks.getByRole("button", { name: "Default" })).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();

  const mode = page.getByRole("group", { name: "Light or dark" });
  await expect(mode.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
  await mode.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 400);
  await expect(mode.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.frameLocator('iframe[title="A report card in light or dark"]').locator("html")).toHaveAttribute("data-bs-theme", "dark");

  const weight = page.getByRole("group", { name: "Weight" });
  await page.getByRole("heading", { name: "Icons that belong with it" }).evaluate((h) => h.scrollIntoView({ block: "start" }));
  await expect(weight.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  await weight.getByRole("button", { name: "Light" }).click();
  await page.waitForTimeout(2500);
  await expect(weight.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("Bootstrap+: the card beside plain Bootstrap, with a line to drag or move with the keys", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/bootstrap");
  const old = page.frameLocator('iframe[title="The same card in plain Bootstrap"]');
  const line = page.getByRole("slider", { name: "Bootstrap and Bootstrap+" });
  const at = async () => Number(await line.getAttribute("aria-valuenow"));
  await expect(line).toHaveCount(0);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.poll(at, { timeout: 15_000 }).toBeGreaterThan(30);
  await page.waitForTimeout(1000);

  // The drag starts on the card itself, not on the handle.
  const box = (await page.locator(".bp-cmp").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await at()).toBe(80);
  await line.press("ArrowLeft");
  expect(await at()).toBe(75);
  await line.press("Home");
  expect(await at()).toBe(0);

  // A look belongs to Bootstrap+ only.
  await page.getByRole("group", { name: /^Look of the examples/ }).getByRole("button", { name: "Forest" }).click();
  await expect(card(page).locator(".ui-btn").first()).toHaveCSS("background-color", "rgb(21, 128, 61)");
  await expect(old.locator(".btn-primary")).toHaveCSS("background-color", "rgb(13, 110, 253)");

  await page.getByRole("group", { name: "The card alone, or beside Bootstrap" }).getByRole("button", { name: "Card" }).click();
  await expect(line).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Bootstrap+: with less motion, everything is in its final state at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/bootstrap");
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("group", { name: "Light or dark" }).getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("heading", { name: "Charts from a table" }).scrollIntoViewIfNeeded();
  const bar = page.frameLocator('iframe[title="Orders by day"]').locator(".ui-chart-plot path").first();
  await expect(bar).toBeVisible({ timeout: 20_000 });
  expect(await bar.evaluate((b) => [getComputedStyle(b).opacity, b.getAnimations().length])).toEqual(["1", 0]);
  await expect(page.locator(".bp-shades[data-wave], .bp-wall[data-wave]")).toHaveCount(0);
});

test("Bootstrap+: every component is one click away, and nothing is wider than the screen", async ({ page }) => {
  await page.goto("/bootstrap");
  await expect(page.getByRole("region", { name: "All 66 components" }).getByRole("listitem")).toHaveCount(66);
  await expect(page.getByText("Not affiliated with Bootstrap")).toBeVisible();
  for (const width of [360, 390, 820, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
  }
});
