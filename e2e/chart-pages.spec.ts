import { expect, test, type Page } from "@playwright/test";
import { BAR_CHART, LINE_CHART, PIE_CHART } from "../src/lib/ui-theme/components/charts";
import type { UiComponent } from "../src/lib/ui-theme/components/types";
import { watchErrors } from "./helpers";

const ex = (c: UiComponent, id: string) => c.examples.find((e) => e.id === id)!.html;

/** A plain page as someone would make it: Bootstrap, ui.css, the copied HTML, and ui.js as a file. */
async function realPage(page: Page, body: string, head = "") {
  await page.goto("/ui.css");
  await page.setContent(
    `<!doctype html><html lang="en"><head><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css">${head}<script src="/ui.js" defer></script></head><body class="p-4">${body}</body></html>`,
    { waitUntil: "load" },
  );
}

test("a chart's table comes in pages, and visitors can pick how many rows", async ({ page }) => {
  const errors = watchErrors(page);
  await realPage(page, ex(LINE_CHART, "one"));
  const fig = page.locator("figure.ui-chart");
  const rows = fig.locator("tbody tr");
  const pages = fig.locator(".ui-chart-pages");

  // While the chart shows, screen readers get every row, and there are no pages to turn.
  await expect(fig.locator("tbody tr[hidden]")).toHaveCount(0);
  await expect(pages).toBeHidden();

  await fig.getByRole("button", { name: "Show as table" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(5);
  await expect(pages).toContainText("1–5 of 12");
  const tall = (await fig.locator(".ui-chart-table").boundingBox())!.height;

  await pages.getByRole("button", { name: "Next page" }).click();
  await expect(rows.filter({ visible: true }).first()).toContainText("Jun");
  await expect(pages.getByRole("button", { name: "Next page" })).toBeFocused();
  await pages.getByRole("button", { name: "Page 3" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(2);
  // A half-filled last page stays as tall as the others.
  expect(Math.abs((await fig.locator(".ui-chart-table").boundingBox())!.height - tall)).toBeLessThan(4);

  // The site's own select menu, not the browser's.
  await pages.getByRole("button", { name: /Rows per page/ }).click();
  await page.getByRole("option", { name: "10" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(10);
  await expect(pages).toContainText("1–10 of 12");
  await pages.getByRole("button", { name: /Rows per page/ }).click();
  await page.getByRole("option", { name: "20" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(12);
  // One page: no page buttons, but the menu stays so you can go back.
  await expect(pages.locator(".ui-pagination")).toBeHidden();
  await expect(pages.getByRole("button", { name: /Rows per page/ })).toBeVisible();

  await fig.getByRole("button", { name: "Show as chart" }).click();
  await expect(fig.locator("tbody tr[hidden]")).toHaveCount(0);
  await expect(pages).toBeHidden();
  expect(errors).toEqual([]);
});

test("a long bar chart pages its bars, all on one scale", async ({ page }) => {
  const errors = watchErrors(page);
  await realPage(page, ex(BAR_CHART, "pages"));
  const fig = page.locator("figure.ui-chart");
  const bars = fig.locator(".ui-chart-plot svg path");
  const width = async (i: number) => (await bars.nth(i).boundingBox())!.width;
  const height = async () => (await fig.locator(".ui-chart-plot svg").boundingBox())!.height;

  await expect(bars).toHaveCount(5);
  const [first, full] = [await width(0), await height()];
  await fig.getByRole("button", { name: "Page 3" }).click();
  await expect(bars).toHaveCount(2);
  // Notebook sold 180 and Batik shirt 1,820: its bar is a tenth as long, though it leads its page.
  expect((await width(0)) / first).toBeCloseTo(180 / 1820, 1);
  expect(await height()).toBe(full);

  // The arrow keys go on to the next page, and back.
  await fig.getByRole("button", { name: "Page 1" }).click();
  await fig.locator(".ui-chart-plot > svg").focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await expect(fig.locator(".ui-chart-tip-head")).toHaveText("Wau kite");
  await expect(fig.locator(".ui-chart-pages")).toContainText("6–10 of 12");
  await page.keyboard.press("ArrowUp");
  await expect(fig.locator(".ui-chart-tip-head")).toHaveText("Pewter mug");
  expect(errors).toEqual([]);
});

test("the pie chart's list design: names and slices light up together", async ({ page }) => {
  const errors = watchErrors(page);
  await realPage(page, ex(PIE_CHART, "long") + ex(PIE_CHART, "notes"));
  const [long, notes] = [0, 1].map((i) => page.locator("figure.ui-chart").nth(i));
  const items = long.locator(".ui-chart-item");
  const centre = long.locator(".ui-chart-centre");
  const faded = (i: number) => long.locator(`path[data-slice="${i}"]`).evaluate((p) => (p as SVGPathElement).style.opacity);

  await expect(items).toHaveCount(5);
  await expect(long.locator("path[data-slice]")).toHaveCount(12);
  await expect(centre).toHaveText("235Staff");
  await expect(long.locator(".ui-chart-legend")).toBeHidden();

  await items.nth(1).hover();
  await expect(items.nth(1)).toHaveClass(/is-active/);
  await expect(centre).toHaveText("3515% of total");
  expect(await faded(1)).toBe("1");
  expect(await faded(0)).toBe("0.35");

  // A slice whose name is on another page turns the list to it.
  await long.locator('path[data-slice="11"]').dispatchEvent("pointermove");
  await expect(items).toHaveCount(2);
  await expect(items.filter({ hasText: "Kangar" })).toHaveClass(/is-active/);
  await expect(long.locator(".ui-chart-pages")).toContainText("11–12 of 12");

  await long.locator(".ui-chart-donut svg").focus();
  await page.keyboard.press("Home");
  await expect(items.filter({ hasText: "Kuala Lumpur" })).toHaveClass(/is-active/);

  await expect(notes.locator(".ui-chart-item small")).toHaveText(["Arrives in 3 to 5 working days", "Arrives the next working day", "Ready after 2 hours"]);
  await expect(notes.locator(".ui-chart-pages")).toBeHidden();
  expect(errors).toEqual([]);
});

test("pages can be turned off, and an older ui.css gets none", async ({ page }) => {
  const errors = watchErrors(page);
  await realPage(page, ex(BAR_CHART, "pages").replace("data-ui-chart", 'data-paginate="false" data-ui-chart'));
  await expect(page.locator(".ui-chart-plot svg path")).toHaveCount(12);
  await expect(page.locator(".ui-chart-pages")).toHaveCount(0);

  await realPage(page, ex(BAR_CHART, "pages") + ex(PIE_CHART, "long"), "<style>:root { --ui-version: 12 }</style>");
  await expect(page.locator("figure").first().locator(".ui-chart-plot svg path")).toHaveCount(12);
  await expect(page.locator(".ui-chart-pages")).toHaveCount(0);
  await expect(page.locator(".ui-chart-items")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the docs previews turn pages too", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components/bar-chart");
  await page.locator('article[aria-label="Bar chart: A long list, in pages"]').scrollIntoViewIfNeeded();
  const frame = page.frameLocator('iframe[title="Preview of Bar chart: A long list, in pages"]');
  await expect(frame.locator(".ui-chart-plot svg path")).toHaveCount(5, { timeout: 20_000 });
  await frame.getByRole("button", { name: "Page 3" }).click();
  await expect(frame.locator(".ui-chart-plot svg path")).toHaveCount(2);
  await frame.getByRole("button", { name: /Rows per page/ }).click();
  // The list slides in. A click in its first moments, faster than any hand, doesn't reach the frame.
  await frame.locator(".ui-select-pop").evaluate(async (e) => void (await Promise.all(e.getAnimations().map((a) => a.finished))));
  await frame.getByRole("option", { name: "20" }).click();
  await expect(frame.locator(".ui-chart-plot svg path")).toHaveCount(12);
  expect(errors).toEqual([]);
});

test("a chart with several series, shown as a table on a phone, scrolls by itself and not the page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await realPage(page, ex(LINE_CHART, "several"));
  await page.getByRole("button", { name: "Show as table" }).click();
  const box = page.locator(".ui-chart-table");
  // Narrower than its table, so there is something to scroll.
  await box.evaluate((e) => (e.style.width = "240px"));
  expect(await box.evaluate((e) => e.scrollWidth > e.clientWidth && e.scrollHeight === e.clientHeight)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

/** Each page, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["line-chart", ".ui-chart-plot svg"],
  ["column-chart", ".ui-chart-plot svg"],
  ["bar-chart", ".ui-chart-plot svg"],
  ["pie-chart", ".ui-chart-plot svg"],
  ["segmented-bar", ".ui-seg"],
  ["meter-list", ".ui-meters"],
  ["sparkline", ".ui-sparkline svg"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const choice = (page: Page, option: string, name: string) => stage(page).getByRole("group", { name: option, exact: true }).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });
/** All of it is in its frame: nothing is cut off, and there is no way to scroll to it. */
const whole = (page: Page, why: string) =>
  expect
    .poll(() => frame(page).locator("[data-spot] > *").first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && Math.round(r.bottom) <= innerHeight && Math.round(r.right) <= innerWidth && e.scrollWidth <= e.clientWidth + 1; }), why)
    .toBe(true);

for (const some of [PAGES.slice(0, 4), PAGES.slice(4)])
  test(`Charts: the real thing on top and in the steps, all of it in view at every width (${some[0][0]} to ${some.at(-1)![0]})`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    for (const [id, part] of some) {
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
        }
        const table = frame(page).getByRole("button", { name: "Show as table" });
        if (await table.count()) {
          await table.click();
          await whole(page, `${id} at ${width}, as a table`);
        }
      }
    }
    expect(errors).toEqual([]);
  });

test("Line and column chart: options change the drawing and both codes", async ({ page }) => {
  await calm(page);
  await page.goto("/components/line-chart");
  const svg = frame(page).locator(".ui-chart-plot > svg");
  await expect(svg).toHaveAttribute("height", "260");
  await expect(frame(page).locator(".ui-chart-legend")).toBeHidden();
  await stage(page).getByRole("group", { name: "Colour", exact: true }).getByRole("button", { name: /^Success/ }).click();
  await choice(page, "Height", "320 px").click();
  await expect(svg).toHaveAttribute("height", "320");
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "HTML" }).click();
  await expect(code(page)).toContainText('<th scope="col" data-color="success">Sales</th>');
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code(page)).toContainText(":colors=\"['Sales' => 'success']\"");
  await expect(code(page)).toContainText('head="Month"');
  // A month without a number: the line stops and goes on, and the code says null.
  await choice(page, "September", "Not known").click();
  await expect(code(page)).toContainText("12200, null, 14000");
  await choice(page, "Lines", "Three").click();
  await expect(frame(page).locator(".ui-chart-legend li")).toHaveText(["Online", "In store", "Marketplace"]);
  await expect(stage(page).getByRole("group", { name: "Colour", exact: true })).toHaveCount(0);

  // As a table, with more rows, the frame gets taller with it.
  await frame(page).getByRole("button", { name: "Show as table" }).click();
  await frame(page).getByRole("button", { name: /Rows per page/ }).click();
  await frame(page).getByRole("option", { name: "20" }).click();
  await expect(frame(page).locator("tbody tr").filter({ visible: true })).toHaveCount(12);
  await whole(page, "twenty rows");

  await page.goto("/components/column-chart");
  await choice(page, "Columns", "Below zero").click();
  await choice(page, "Colours", "Loss and best").click();
  await expect(frame(page).locator(".ui-chart-plot svg path")).toHaveCount(6);
  await expect(code(page)).toContainText("['Mar' => 'danger', 'Jun' => 'success']");
  await choice(page, "Columns", "Stacked").click();
  await expect(code(page)).toContainText(" stacked");
  await expect(stage(page).getByText("Stack only what adds up to one total.")).toBeVisible();
});

test("Bar and pie chart: long lists come in pages, and a pie never gets twelve parts", async ({ page }) => {
  await calm(page);
  await page.goto("/components/bar-chart");
  const bars = frame(page).locator(".ui-chart-plot svg path");
  await expect(bars).toHaveCount(5);
  await choice(page, "Bars", "Twelve").click();
  await frame(page).getByRole("button", { name: "Page 3" }).click();
  await expect(bars).toHaveCount(2);
  await choice(page, "Shows", "All at once").click();
  await expect(bars).toHaveCount(12);
  await whole(page, "twelve bars");
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code(page)).toContainText(':paginate="false"');

  await page.goto("/components/pie-chart");
  await choice(page, "Design", "Doughnut and list").click();
  await choice(page, "Under a name", "A line of text").click();
  await expect(frame(page).locator(".ui-chart-item small")).toHaveCount(4);
  await choice(page, "Parts", "Twelve").click();
  await expect(frame(page).locator("path[data-slice]")).toHaveCount(12);
  await choice(page, "Design", "Pie").click();
  await expect(frame(page).locator("path[data-slice]")).toHaveCount(4);
});

test("Segmented bar, meters and sparkline: their colours are in the drawing and in both codes", async ({ page }) => {
  await calm(page);
  await page.goto("/components/segmented-bar");
  await choice(page, "Look", "Thin, with a list").click();
  await choice(page, "Colours", "Your theme").click();
  const fill = (part: string) => frame(page).locator(part).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  await expect.poll(async () => (await fill(".ui-seg > span")) === (await fill(".ui-seg-list .ui-chart-key"))).toBe(true);
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code(page)).toContainText("'Online' => 'primary'");

  await page.goto("/components/meter-list");
  await choice(page, "First row", "Past its target").click();
  await expect(frame(page).getByRole("meter").first()).toHaveAttribute("aria-valuetext", "100% of RM 50,000");
  await choice(page, "Targets in", "kg").click();
  await expect(frame(page).locator(".ui-meter-figure").first()).toHaveText("100% of 50,000 kg");

  await page.goto("/components/sparkline");
  await choice(page, "Line", "Success").click();
  await expect(frame(page).locator(".ui-sparkline").first()).toHaveAttribute("data-color", "success");
  await choice(page, "Where", "In a card").click();
  await expect(frame(page).locator(".ui-stat-value")).toBeVisible();
  await expect(code(page)).toContainText(":trend=");
});

test("Charts: a playground shows its tooltip once, and ends where it began", async ({ page }) => {
  await page.goto("/components/line-chart");
  const tip = frame(page).locator(".ui-chart-tip");
  await expect(tip).toBeVisible({ timeout: 10_000 });
  await expect(choice(page, "Lines", "Three")).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });
  await expect(choice(page, "Lines", "One")).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });
  await expect(tip).toBeHidden();
});
