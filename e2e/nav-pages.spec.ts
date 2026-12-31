import { expect, test, type Page } from "@playwright/test";
import { watchErrors } from "./helpers";

/** Each page of Navigation, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["navbar", ".ui-navbar"],
  ["nav-link", ".ui-nav-link"],
  ["sidebar", ".ui-sidebar"],
  ["breadcrumb", ".ui-breadcrumb"],
  ["tabs", ".ui-tabs"],
  ["pagination", ".ui-pagination"],
  ["steps", ".ui-steps"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const group = (page: Page, option: string) => stage(page).getByRole("group", { name: option, exact: true });
const choice = (page: Page, option: string, name: string) => group(page, option).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
const lang = (page: Page, name: "HTML" | "Blade") => page.getByRole("group", { name: "Your project uses" }).getByRole("button", { name }).first().click();
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });
const now = (page: Page, link: string) => frame(page).locator(`${link}[aria-current="page"]`);
/** All of it is in its frame: nothing is cut off, and there is no way to scroll to it. */
const whole = (page: Page, why: string) =>
  expect
    .poll(() => frame(page).locator("[data-spot] > *").first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && Math.round(r.bottom) <= innerHeight && Math.round(r.right) <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), why)
    .toBe(true);

/** The options fill their box: no empty cell beside one of them. */
const filled = (page: Page, why: string) =>
  expect
    .poll(() => stage(page).locator(".cx-choices").evaluate((e) => { const area = (x: Element) => x.getBoundingClientRect().width * x.getBoundingClientRect().height; return [...e.children].reduce((n, x) => n + area(x), 0) / area(e); }), why)
    .toBeGreaterThan(0.97);

for (const [id, part] of PAGES)
  test(`Navigation: ${id}, the real thing on top and in the steps, all of it in view at every width`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto(`/components/${id}`);
    await expect(frame(page).locator(part).first(), id).toBeVisible();
    await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
    await expect(page.locator("#setup .cx-result iframe").contentFrame().locator(part).first(), id).toBeVisible();
    const groups = stage(page).locator(".cx-choices").getByRole("group");
    for (const width of [360, 667, 820, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
      await whole(page, `${id} at ${width}`);
      if (width !== 360 && width !== 1440) continue;
      // The last choice of every option, on top of the ones before it.
      for (let i = 0; i < (await groups.count()); i++) {
        await groups.nth(i).getByRole("button").last().click();
        await whole(page, `${id} at ${width}, option ${i + 1}`);
        await filled(page, `${id} at ${width}, option ${i + 1}`);
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}, last choices`).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
  });

test("Top bar: a row on a desktop of any column width, and a menu button on a phone that opens it", async ({ page }) => {
  await calm(page);
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/components/navbar");
    const menu = frame(page).getByRole("button", { name: "Open the menu" });
    const orders = frame(page).getByRole("link", { name: "Orders" });
    for (const from of ["992 px", "768 px", "576 px"]) {
      await choice(page, "In a row from", from).click();
      await expect(menu, `${from} at ${width}`).toBeHidden();
      await expect(orders, `${from} at ${width}`).toBeVisible();
    }
    await stage(page).getByRole("button", { name: "Phone", exact: true }).click();
    await expect(orders).toBeHidden();
    await menu.click();
    await expect(orders).toBeVisible();
    await expect(frame(page).getByRole("button", { name: "New order" })).toBeVisible();
    await whole(page, `the open menu at ${width}`);
    // A link in the open menu is the page you are on now.
    await frame(page).getByRole("link", { name: "Reports" }).click();
    await expect(now(page, ".ui-nav-link")).toHaveText("Reports");
    await expect(choice(page, "Current page", "Reports")).toHaveAttribute("aria-pressed", "true");
  }
});

test("Navigation: a click in the display goes there, and both codes say so", async ({ page }) => {
  const errors = watchErrors(page);
  await calm(page);
  const both = async (html: string, blade: string) => {
    await lang(page, "HTML");
    await expect(code(page)).toContainText(html);
    await lang(page, "Blade");
    await expect(code(page)).toContainText(blade);
  };

  await page.goto("/components/sidebar");
  await frame(page).getByRole("link", { name: "Settings" }).click();
  await expect(frame(page).getByText("The settings page")).toBeVisible();
  await both('<a href="/settings" class="ui-nav-link" aria-current="page">', '<x-ui.nav-link href="/settings" icon="gear" active>');

  await page.goto("/components/breadcrumb");
  await frame(page).getByRole("link", { name: "Orders" }).click();
  await expect(frame(page).getByRole("heading", { name: "Orders" })).toBeVisible();
  await both('<span aria-current="page">Orders</span>', ":items=\"['Orders' => null]\"");

  await page.goto("/components/nav-link");
  await choice(page, "Icon", "None").click();
  // Without an icon there is nothing to measure.
  await expect(frame(page).locator(".ui-nav-link svg")).toHaveCount(0);
  await expect(stage(page).locator(".cx-dims")).toHaveCount(0);

  await page.goto("/components/tabs");
  await frame(page).getByRole("link", { name: "History" }).click();
  await expect(frame(page).getByText("Paid yesterday, sent today")).toBeVisible();
  await both('class="ui-tab" aria-current="page">History</a>', 'active="History"');
  await choice(page, "Look", "Pills").click();
  await expect(code(page)).toContainText('variant="pills" active="Paid"');

  await page.goto("/components/steps");
  await frame(page).getByRole("button", { name: "Next" }).click();
  await frame(page).getByRole("button", { name: "Place order" }).click();
  await expect(frame(page).getByRole("heading", { name: "Order placed" })).toBeVisible();
  await expect(frame(page).locator(".ui-step.is-done")).toHaveCount(3);
  await both("(done)", ':current="4"');
  await frame(page).getByRole("button", { name: "Start again" }).click();
  await expect(code(page)).toContainText(':current="1"');
  expect(errors).toEqual([]);
});

test("Tabs: the open one stays in view when the row scrolls on a phone", async ({ page }) => {
  await calm(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/components/tabs");
  await choice(page, "Tabs", "Six").click();
  const row = frame(page).locator(".ui-tabs");
  await expect.poll(() => row.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  await frame(page).getByRole("link", { name: "Notes" }).click();
  await expect(now(page, ".ui-tab")).toHaveText("Notes");
  await expect(now(page, ".ui-tab")).toBeInViewport({ ratio: 0.95 });
  await choice(page, "Open", "Details").click();
  await expect(now(page, ".ui-tab")).toBeInViewport({ ratio: 0.95 });
});

test("Pagination: the pages Laravel links to, to the last one and back, and the route in the steps", async ({ page }) => {
  await calm(page);
  await page.goto("/components/pagination");
  const numbers = frame(page).locator(".ui-page-n");
  await expect(numbers).toHaveText(["1", "2", "3", "4", "5", "6", "…", "9", "10"]);
  await frame(page).getByRole("link", { name: "Next page" }).click();
  await expect(now(page, ".ui-page")).toHaveText("3");
  await expect(frame(page).getByText("Showing 21 to 30 of 95")).toBeVisible();
  await frame(page).getByRole("link", { name: "10", exact: true }).click();
  await expect(frame(page).getByText("Showing 91 to 95 of 95")).toBeVisible();
  await expect(frame(page).getByRole("link", { name: "Next page" })).toHaveCount(0);
  // A long list has gaps on both sides, and a page with no choice of its own gets one.
  await choice(page, "Orders", "384").click();
  await frame(page).getByRole("link", { name: "38", exact: true }).click();
  await expect(numbers).toHaveText(["1", "2", "…", "34", "35", "36", "37", "38", "39"]);
  await expect(choice(page, "Page", "38")).toHaveAttribute("aria-pressed", "true");
  // Fewer pages than that: it goes to the last one there is.
  await choice(page, "Orders", "28").click();
  await expect(now(page, ".ui-page")).toHaveText("3");
  await choice(page, "Shows", "Only the arrows").click();
  await expect(numbers).toHaveCount(0);
  await expect(stage(page).getByText("simplePaginate(10)")).toBeVisible();
  await lang(page, "Blade");
  await expect(page.locator("#setup")).toContainText("Order::latest()->paginate(10)");
});

test("Top bar: the layout's code leaves the current page to the links", async ({ page }) => {
  await calm(page);
  await page.goto("/components/navbar");
  await lang(page, "Blade");
  await expect(page.locator("#setup .cx-result pre")).toContainText('<x-ui.nav-link href="/orders">Orders</x-ui.nav-link>');
  await expect(code(page)).toContainText('<x-ui.nav-link href="/orders" active>');
});

test("Top bar shows itself on a phone once, and a click ends that on the desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/components/navbar");
  const phone = stage(page).getByRole("button", { name: "Phone", exact: true });
  const desktop = stage(page).getByRole("button", { name: "Desktop", exact: true });
  await expect(phone).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
  await expect(frame(page).getByRole("link", { name: "Orders" })).toBeVisible();
  await choice(page, "Button", "None").click();
  await expect(desktop).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).getByRole("button", { name: "New order" })).toHaveCount(0);
});
