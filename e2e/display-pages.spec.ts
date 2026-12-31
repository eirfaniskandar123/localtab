import { type Page, expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

/** Each page, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["card", ".ui-card"],
  ["badge", ".ui-badge"],
  ["table", ".ui-table"],
  ["stat", ".ui-stat-value"],
  ["avatar", ".ui-avatar"],
  ["details", ".ui-details"],
  ["list-group", ".ui-list"],
  ["accordion", ".ui-accordion"],
  ["accordion-item", ".ui-accordion-item"],
  ["timeline", ".ui-timeline"],
  ["progress", ".ui-progress"],
  ["empty", ".ui-empty"],
  ["icon", ".ui-icon"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const choice = (page: Page, option: string, name: string) => stage(page).getByRole("group", { name: option, exact: true }).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

for (const some of [PAGES.slice(0, 7), PAGES.slice(7)])
  test(`Data display: the real thing on top and in the steps, at every width (${some[0][0]} to ${some.at(-1)![0]})`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    for (const [id, part] of some) {
      await page.goto(`/components/${id}`);
      await expect(frame(page).locator(part).first(), id).toBeVisible();
      await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
      await expect(page.locator("#setup .cx-result iframe").contentFrame().locator(part).first(), id).toBeVisible();
      for (const width of [360, 667, 820, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
        // All of it fits in its frame, whatever is chosen first.
        await expect
          .poll(() => frame(page).locator(part).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && (r.right <= innerWidth || !!e.closest(".ui-table-wrap")); }), `${id} fits at ${width}`)
          .toBe(true);
      }
    }
    expect(errors).toEqual([]);
  });

test("Badge and card: options change the real thing and both codes", async ({ page }) => {
  await calm(page);
  await page.goto("/components/badge");
  const badge = frame(page).locator(".ui-badge");
  await expect(badge).toHaveText("Paid");
  await stage(page).getByRole("group", { name: "Colour", exact: true }).getByRole("button", { name: /^Danger/ }).click();
  await choice(page, "Style", "Solid").click();
  await expect(badge).toHaveText("Failed");
  await expect(badge).toHaveClass("ui-badge ui-badge-solid ui-badge-danger");
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code(page)).toHaveText('<x-ui.badge variant="solid" color="danger">Failed</x-ui.badge>');

  await page.goto("/components/card");
  await choice(page, "The card is", "One link").click();
  // A link can't hold buttons.
  await expect(choice(page, "Buttons", "None")).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).locator("a.ui-card-link")).toBeVisible();
  await expect(code(page)).toContainText('href="/orders/1042"');
  // The link in the example goes nowhere.
  await frame(page).locator("a.ui-card-link").click();
  await expect(frame(page).locator(".ui-card-title")).toHaveText("Order #1042");
  expect(new URL(page.url()).pathname).toBe("/components/card");
  await choice(page, "Buttons", "Yes").click();
  await expect(choice(page, "The card is", "A box")).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).locator(".ui-card-footer .ui-btn")).toHaveCount(2);
});

test("Table: what it does on a phone is shown on a phone", async ({ page }) => {
  await calm(page);
  await page.goto("/components/table");
  const display = (part: string) => frame(page).locator(part).first().evaluate((e) => getComputedStyle(e).display);
  await expect.poll(() => display("tbody tr")).toBe("table-row");
  await choice(page, "On a phone", "Cards").click();
  await expect(stage(page).getByRole("button", { name: "Phone", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => display("tbody tr")).toBe("grid");
  await expect(stage(page).getByText("It only changes on a phone.")).toBeVisible();
  // The last card is not cut off.
  await expect.poll(() => frame(page).locator("tbody tr").last().evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await choice(page, "On a phone", "Fewer columns").click();
  const more = frame(page).locator(".ui-table-more");
  await expect(more).toHaveCount(3);
  // What is left fits without a scroll.
  await expect.poll(() => frame(page).locator(".ui-table-wrap").evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  for (const i of [0, 1, 2]) await more.nth(i).click();
  await expect(frame(page).getByText("3 Dec 2026").filter({ visible: true })).toHaveCount(2);
  await expect.poll(() => frame(page).locator(".ui-table-wrap").evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await choice(page, "Shows", "Nothing yet").click();
  await expect(frame(page).locator(".ui-table-empty")).toBeVisible();
});

test("Accordion opens in its frame, the avatar has a picture, and the stat card its trend line", async ({ page }) => {
  await calm(page);
  await page.goto("/components/accordion");
  const buttons = frame(page).locator(".ui-accordion-button");
  await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "false");
  await buttons.nth(1).click();
  await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "true");
  await choice(page, "Starts with", "All open").click();
  await expect(frame(page).locator('.ui-accordion-button[aria-expanded="true"]')).toHaveCount(await buttons.count());
  // The longest state still fits.
  await expect.poll(() => frame(page).locator(".ui-accordion").evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true);

  await page.goto("/components/avatar");
  await choice(page, "Shows", "Picture").click();
  await expect.poll(() => frame(page).locator("img.ui-avatar").evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  await expect(code(page)).toContainText('src="/photos/aisyah.jpg"');

  await page.goto("/components/stat");
  await choice(page, "Trend line", "Yes").click();
  await expect(frame(page).locator(".ui-sparkline svg")).toBeVisible();
});

test("Accordion: a click that ends the demo halfway leaves the display as its options say", async ({ page }) => {
  await page.goto("/components/accordion");
  const open = frame(page).locator(".ui-accordion-button");
  // The demo closed the first question and opened the second.
  await expect(open.nth(1)).toHaveAttribute("aria-expanded", "true", { timeout: 20_000 });
  await stage(page).locator("dt").first().click();
  await page.waitForTimeout(700);
  await expect(choice(page, "Starts with", "First open")).toHaveAttribute("aria-pressed", "true");
  await expect(open.nth(0)).toHaveAttribute("aria-expanded", "true");
  await expect(frame(page).locator(".ui-accordion .collapse.show")).toHaveCount(1);
});

test("Data display: a playground shows what it can do once, and ends where it began", async ({ page }) => {
  await page.goto("/components/progress");
  const now = frame(page).getByRole("progressbar");
  await expect(now).toHaveAttribute("aria-valuenow", "100", { timeout: 20_000 });
  await expect(now).toHaveAttribute("aria-valuenow", "80");
});

test("Icon: the words stand in the middle of it at every size, and the gap is measured", async ({ page }) => {
  await calm(page);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/components/icon");
    const row = frame(page).locator("[data-spot] p");
    const off = () =>
      row.evaluate((p) => {
        const icon = p.querySelector("svg")!.getBoundingClientRect();
        const words = document.createRange();
        words.selectNodeContents(p.lastChild!);
        const text = words.getBoundingClientRect();
        return Math.abs(icon.y + icon.height / 2 - (text.y + text.height / 2));
      });
    const says = (name: string) => stage(page).locator(".cx-specs div").filter({ hasText: name }).locator("dd");
    await expect(says("Icon")).toHaveText("20 px");
    for (const [size, icon] of [["The text’s", "20 px"], ["24px", "24 px"], ["40px", "40 px"]]) {
      await choice(page, "Size", size).click();
      await expect(says("Icon")).toHaveText(icon);
      expect(await off(), `${size} at ${width}`).toBeLessThanOrEqual(1.5);
      for (const gap of ["4", "8", "16"]) {
        await choice(page, "Gap", `${gap}px`).click();
        await expect(says("Gap")).toHaveText(`${gap} px`);
      }
    }
    // The lines are in the icon's colour, in light and in dark.
    for (const mode of ["Dark", "Light"]) {
      await stage(page).getByRole("button", { name: mode, exact: true }).click();
      await expect
        .poll(async () => (await stage(page).locator(".cx-dims").evaluate((e) => (e as HTMLElement).style.getPropertyValue("--draw"))) === (await row.locator("svg").evaluate((e) => getComputedStyle(e).color)), `the lines in ${mode}`)
        .toBe(true);
    }
    // On its own there is nothing to keep apart.
    await choice(page, "Beside it", "Nothing").click();
    await expect(says("Gap")).toHaveCount(0);
    await expect(stage(page).getByRole("group", { name: "Gap", exact: true })).toHaveCount(0);
    await expect(says("Icon")).toHaveText("40 px");
  }
});
