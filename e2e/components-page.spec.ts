import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("Components: every group and all 67 components are in the page as it is served", async ({ request }) => {
  const html = await (await request.get("/components")).text();
  const cells = (html.match(/<a[^>]*>/g) ?? []).filter((a) => a.includes('class="group cp-cell"')).map((a) => a.match(/href="(\/components\/[a-z-]+)"/)?.[1]);
  expect(new Set(cells).size).toBe(67);
  for (const id of ["actions", "forms", "display", "tables", "charts", "navigation", "feedback", "layout", "utilities"]) expect(html, id).toContain(`id="${id}"`);
});

test("Components: the field narrows the list, and the names of the groups follow", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components");
  const main = page.getByRole("main");
  const field = main.getByRole("textbox", { name: "Find a component" });
  const cells = main.locator(".cp-grid li:visible");
  const groups = main.getByRole("group", { name: "Groups" }).getByRole("button");
  await expect(groups).toHaveCount(10);
  await expect(cells).toHaveCount(77);

  await field.fill("time picker");
  // What is found shows at once, without drawing itself first.
  await expect(main.locator("[data-draws='later']")).toHaveCount(0);
  await expect(cells).toHaveCount(1);
  await expect(cells.getByRole("link", { name: /^Time picker/ })).toBeVisible();
  await expect(groups).toHaveText(["All", "Form inputs 1"]);
  // Every letter of a word has to be there, and signs don't matter.
  await field.fill("Pop-up");
  await expect(main.getByRole("link", { name: /^Pop-up/ }).first()).toBeVisible();
  await field.fill("zebra");
  await expect(cells).toHaveCount(0);
  await expect(main.getByText("Nothing matches “zebra”.")).toBeVisible();
  await main.getByRole("button", { name: "Show all components" }).click();
  await expect(cells).toHaveCount(77);
  await expect(field).toHaveValue("");

  // Enter opens the first one.
  await field.fill("pie");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/components\/pie-chart$/);
  expect(errors).toEqual([]);
});

test("Components: a group's name shows only that group, and All shows everything again", async ({ page }) => {
  await page.goto("/components");
  const groups = page.getByRole("group", { name: "Groups" });
  const picked = groups.locator("[aria-pressed='true']");
  const heads = page.locator(".cp-part h2:visible");
  await expect(picked).toHaveText("All");
  await expect(heads).toHaveCount(9);
  // Scrolling on doesn't pick another one.
  await page.getByRole("heading", { name: /^Layout/ }).scrollIntoViewIfNeeded();
  await expect(picked).toHaveText("All");
  await groups.getByRole("button", { name: /^Charts/ }).click();
  await expect(picked).toHaveText("Charts 7");
  await expect(heads).toHaveText(["Charts 7"]);
  await expect(page.locator(".cp-grid li:visible")).toHaveCount(7);
  await expect(page.getByRole("heading", { name: /^Charts/ })).toBeInViewport();
  expect(await groups.evaluate((e) => e.getBoundingClientRect().top)).toBeLessThan(3);
  // It's still picked after going to a component and back.
  await page.getByRole("link", { name: /^Pie chart/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pie chart" })).toBeVisible();
  await page.goBack();
  await expect(heads).toHaveText(["Charts 7"]);
  // A search looks through all of them, and starts at the top of what it finds.
  await page.getByRole("textbox", { name: "Find a component" }).fill("button");
  await expect(picked).toHaveText("All");
  await expect(page.getByRole("link", { name: /^Button group/ })).toBeInViewport();
  await page.getByRole("textbox", { name: "Find a component" }).press("Escape");
  await expect(heads).toHaveCount(9);
});

test("Components: every drawing is there after reading down the page", async ({ page }) => {
  await page.goto("/components");
  // Down the page a screen at a time, as someone reads it.
  await expect
    .poll(() => page.evaluate(() => (scrollBy({ top: innerHeight * 0.8, behavior: "instant" }), document.querySelectorAll("[data-draws='later']").length)), { intervals: [150], timeout: 20_000 })
    .toBe(0);
});

test("Components and the page of a component fit every width, with one bar, main part, title and footer", async ({ page }) => {
  for (const path of ["/components", "/components/button", "/components/utilities/text", "/components/install", "/components/whats-new", "/components/datatables"]) {
    await page.goto(path);
    for (const part of ["header", "main", "footer", "h1", "#main"]) await expect(page.locator(part), `${path} ${part}`).toHaveCount(1);
    for (const width of [360, 390, 820, 1100, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}`).toBeLessThanOrEqual(width);
    }
  }
});

test("Components: with less motion, every drawing is there from the start", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/components");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-draws='later']")).toHaveCount(0);
  await page.close();
});

test("Components: the site's bar at the footer doesn't cover the field after a search from far down", async ({ page }) => {
  await page.goto("/components");
  const field = page.getByRole("textbox", { name: "Find a component" });
  await page.getByRole("heading", { name: /^Layout/ }).scrollIntoViewIfNeeded();
  await field.fill("sparkline");
  await expect(page.getByRole("link", { name: /^Sparkline/ })).toBeInViewport();
  await page.waitForTimeout(600);
  await expect(page.locator(".home-bar")).toHaveAttribute("data-at", "page");
  await field.click({ trial: true });
});

test("the parts of Bootstrap+ are in the bar of its own pages, and nowhere else", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Bootstrap+" });
  for (const [path, here] of [
    ["/bootstrap", "Bootstrap+"],
    ["/components", "Components"],
    ["/components/badge", "Components"],
    ["/icons", "Icons"],
    ["/colors", "Colours"],
    ["/theme-builder", "Theme Builder"],
  ]) {
    await page.goto(path);
    await expect(nav.getByRole("link")).toHaveText(["Bootstrap+", "Components", "Icons", "Colours", "Theme Builder"]);
    await expect(nav.locator("[aria-current]")).toHaveText(here);
  }
  // On a phone they are in view too, without the menu.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/icons");
  await expect(nav.getByRole("link", { name: "Theme Builder" })).toBeInViewport({ ratio: 0.99 });
  await nav.getByRole("link", { name: "Components" }).click();
  await expect(page.getByRole("heading", { name: "Components", level: 1 })).toBeVisible();
  for (const path of ["/", "/tools", "/compress-image", "/no-such-page"]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(nav).toHaveCount(0);
  }
});
