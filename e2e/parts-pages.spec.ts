import { type Page, expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

/** Each page, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["table-toolbar", ".ui-dt-toolbar"],
  ["filter-chips", ".ui-dt-chips"],
  ["bulk-actions", ".ui-dt-bulk"],
  ["row-check", ".ui-cell-check input"],
  ["column-picker", "[data-ui-columns] > summary"],
  ["row-actions", ".ui-dt-menu > summary"],
  ["person", ".ui-person"],
  ["table-footer", ".ui-dt-foot"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const choice = (page: Page, option: string, name: string) => stage(page).getByRole("group", { name: option, exact: true }).getByRole("button", { name, exact: true });
const picked = (page: Page, option: string, name: string) => expect(choice(page, option, name)).toHaveAttribute("aria-pressed", "true");
const code = (page: Page) => stage(page).locator("pre code");
const blade = (page: Page) => stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });
const shown = (page: Page) => frame(page).locator("tbody tr:visible");

for (const some of [PAGES.slice(0, 4), PAGES.slice(4)])
  test(`Table parts: the real thing on top and in the steps, at every width (${some[0][0]} to ${some.at(-1)![0]})`, async ({ page }) => {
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
        // All of the display fits in its frame: the part, the table around it and an open menu.
        await expect
          .poll(() => frame(page).locator("[data-spot]").evaluate((e) => [...e.querySelectorAll("*")].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (!!x.closest("details:not([open])") && !x.closest("summary")) || (r.bottom <= innerHeight + 1 && r.top >= -1 && ((r.left >= -1 && r.right <= innerWidth + 1) || !!x.closest(".ui-table-wrap, .ui-tooltip"))); })), `${id} fits at ${width}`)
          .toBe(true);
      }
    }
    expect(errors).toEqual([]);
  });

test("Table toolbar: its search and filters work on the table, and its menu opens from the options", async ({ page }) => {
  await calm(page);
  await page.goto("/components/table-toolbar");
  const menu = frame(page).locator("details").first();
  await expect(menu).toHaveJSProperty("open", true);
  await expect(shown(page)).toHaveCount(5);
  await menu.getByLabel("Paid", { exact: true }).uncheck();
  await expect(shown(page)).toHaveCount(2);
  // Closing it in the display is the same as closing it in the options.
  await menu.locator("summary").click();
  await picked(page, "Filter menu", "Closed");
  await choice(page, "Filter menu", "Open").click();
  await expect(menu).toHaveJSProperty("open", true);
  await choice(page, "Search", "None").click();
  await choice(page, "Filters", "Status, payment").click();
  await expect(frame(page).getByRole("searchbox")).toHaveCount(0);
  await blade(page);
  await expect(code(page)).toContainText(":search=\"false\"");
  await expect(code(page)).toContainText("'payment' => ['FPX', 'Card', 'DuitNow QR']");
  // Without a menu there is nothing to open.
  await choice(page, "Filters", "None").click();
  await expect(stage(page).getByRole("group", { name: "Filter menu" })).toHaveCount(0);
  await choice(page, "Columns", "Yes").click();
  await expect(frame(page).locator("[data-ui-columns]")).toHaveJSProperty("open", true);
});

test("Filter chips and Table footer: what you click in the display is what the options say", async ({ page }) => {
  await calm(page);
  await page.goto("/components/filter-chips");
  await frame(page).getByRole("link", { name: "Remove Status: Paid" }).focus();
  await page.keyboard.press("Enter");
  await picked(page, "Status", "Shipped");
  await expect(shown(page).first()).toContainText("Shipped");
  // The keyboard is still in the display.
  await expect(frame(page).getByRole("link", { name: "Remove Status: Shipped" })).toBeFocused();
  await frame(page).getByRole("link", { name: "Clear filters" }).click();
  await picked(page, "Status", "None");
  await expect(frame(page).locator(".ui-chip")).toHaveCount(0);

  await page.goto("/components/table-footer");
  const says = frame(page).locator(".ui-dt-info");
  await expect(says).toHaveText("Showing 1–10 of 118 orders");
  await frame(page).getByRole("link", { name: "3", exact: true }).click();
  await expect(says).toHaveText("Showing 21–30 of 118 orders");
  await picked(page, "Page", "Between");
  await frame(page).getByRole("link", { name: "Next page" }).click();
  await expect(says).toHaveText("Showing 31–40 of 118 orders");
  await choice(page, "Page", "Last").click();
  await expect(says).toHaveText("Showing 111–118 of 118 orders");
  // Rows per page starts at the first page again.
  await frame(page).getByRole("button", { name: "Rows per page" }).click();
  await frame(page).getByRole("option", { name: "25" }).click();
  await expect(says).toHaveText("Showing 1–25 of 118 orders");
  await picked(page, "Page", "First");
  await choice(page, "Rows per page", "None").click();
  await blade(page);
  await expect(code(page)).toHaveText('<x-ui.table-footer id="orders" :rows="$orders" noun="orders" :per-page="[]" />');
});

test("Bulk actions and tick boxes: the bar counts, its buttons work, and nothing asks with a pop-up of the browser", async ({ page }) => {
  await calm(page);
  let asked = 0;
  page.on("dialog", (d) => (asked++, d.dismiss()));
  await page.goto("/components/bulk-actions");
  const bar = frame(page).locator("[data-ui-bulk]");
  await expect(bar).toContainText("2 selected");
  await frame(page).getByRole("checkbox", { name: "Select order #1049" }).check();
  await expect(bar).toContainText("3 selected");
  await bar.getByRole("button", { name: "Delete" }).click();
  await expect(shown(page)).toHaveCount(1);
  await expect(bar).toBeHidden();
  expect(asked).toBe(0);
  await expect(code(page)).toContainText("return confirm('Delete the ticked orders?')");
  await choice(page, "Buttons", "One").click();
  await expect(shown(page)).toHaveCount(4);
  await expect(bar.getByRole("button", { name: "Delete" })).toHaveCount(0);

  await page.goto("/components/row-check");
  await choice(page, "Tick all", "Yes").click();
  await frame(page).getByRole("checkbox", { name: "Select all orders" }).check();
  await expect(frame(page).locator('tbody tr[aria-selected="true"]')).toHaveCount(4);
  await choice(page, "Table", "Your own").click();
  await blade(page);
  await expect(code(page)).toContainText('<x-ui.row-check id="orders" :value="$order->id"');
});

test("Fewer columns on a phone: a number in the last column keeps off the edge, and the row menu doesn't need the room", async ({ page }) => {
  await calm(page);
  await page.setViewportSize({ width: 390, height: 800 });
  const last = () => frame(page).locator("tbody tr").first().locator("td:visible").last();
  await page.goto("/components/bulk-actions");
  await expect(last()).toHaveClass("ui-num");
  await expect(last()).toHaveCSS("padding-right", "8px");
  await page.goto("/components/row-actions");
  await expect(last()).toHaveCSS("padding-right", "0px");
});

test("Column picker and row menu: they open, do their work, and a hidden column isn't remembered here", async ({ page }) => {
  await calm(page);
  await page.goto("/components/column-picker");
  const heads = frame(page).locator("thead th:visible");
  await expect(heads).toHaveCount(6);
  await frame(page).getByLabel("Payment").uncheck();
  await expect(heads).toHaveCount(5);
  await choice(page, "Columns", "Four").click();
  await expect(heads).toHaveCount(6);
  await expect(frame(page).getByRole("checkbox")).toHaveCount(4);

  await page.goto("/components/row-actions");
  const first = frame(page).locator("details").first();
  await expect(first).toHaveJSProperty("open", true);
  await expect(first.getByRole("link", { name: "Cancel order" })).toBeVisible();
  await choice(page, "Red line", "None").click();
  await expect(first.getByRole("link")).toHaveText(["View", "Edit", "Send receipt"]);
  await expect(first).toHaveJSProperty("open", true);
  // Only one is open at a time.
  await frame(page).locator("details").nth(4).locator("summary").click();
  await expect(first).toHaveJSProperty("open", false);
  await picked(page, "Menu", "Closed");
});

test("The HTML of the steps works when you paste it in a page of your own", async ({ page }) => {
  /** The steps' HTML, in a page with Bootstrap, ui.css and ui.js. */
  const pasted = async (id: string, from = "#setup .cx-result pre code") => {
    const body = (await page.locator(from).textContent())!;
    await page.goto("/ui.css");
    await page.setContent(`<!doctype html><html lang="en"><head><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css"><script src="/ui.js" defer></script></head><body class="p-3">${body}</body></html>`, { waitUntil: "load" });
    await page.evaluate(() => document.addEventListener("submit", (e) => (e.preventDefault(), (document.title = `${(e.target as HTMLFormElement).id} ${new URLSearchParams([...new FormData(e.target as HTMLFormElement)].map(([k, v]) => [k, String(v)]))}`)), true));
    await expect(page.locator("[data-ui-dt]"), id).toHaveAttribute("data-ui-ready", "");
  };
  await calm(page);
  await page.goto("/components/table-footer");
  await pasted("table-footer");
  await page.getByRole("button", { name: "Rows per page" }).click();
  await page.getByRole("option", { name: "25" }).click();
  await expect(page).toHaveTitle("orders-find per_page=25");

  await page.goto("/components/bulk-actions");
  await pasted("bulk-actions");
  const bar = page.locator("[data-ui-bulk]");
  await expect(bar).toBeHidden();
  await page.getByRole("checkbox", { name: "Select order #1052" }).check();
  await expect(bar).toContainText("1 selected");
  await bar.getByRole("button", { name: "Mark as shipped" }).click();
  await expect(page).toHaveTitle("orders-bulk ids%5B%5D=1052");

  await page.goto("/components/column-picker");
  await pasted("column-picker");
  await page.locator("summary").click();
  await page.getByLabel("Payment").uncheck();
  await expect(page.locator("thead th:visible")).toHaveText(["Order", "Date"]);

  for (const table of ["The data table", "Your own"]) {
    await page.goto("/components/row-check");
    await choice(page, "Table", table).click();
    await choice(page, "Tick all", "Yes").click();
    await expect(code(page)).toContainText("data-ui-select-all");
    await pasted("row-check", "#playground pre code");
    await page.getByRole("checkbox", { name: "Select all orders" }).check();
    await expect(page.getByRole("checkbox", { name: "Select order #1052" })).toBeChecked();
  }
});

test("Person cell: the gap is measured, and the colour and initials change", async ({ page }) => {
  await calm(page);
  await page.goto("/components/person");
  const says = (name: string) => stage(page).locator(".cx-specs div").filter({ hasText: name }).locator("dd");
  await expect(says("Circle")).toHaveText("32 px");
  await expect(says("Gap")).toHaveText("10 px");
  await expect(says("Text")).toHaveText("16 px");
  await stage(page).getByRole("group", { name: "Colour", exact: true }).getByRole("button", { name: /^Success/ }).click();
  await choice(page, "Initials", "KB").click();
  await expect(frame(page).locator(".ui-avatar")).toHaveClass("ui-avatar ui-avatar-sm ui-avatar-success");
  await blade(page);
  await expect(code(page)).toHaveText('<x-ui.person name="Aisyah Rahman" email="aisyah@kedaibatik.my" initials="KB" color="success" />');
});

test("Table parts: a playground shows what it can do once, and ends where it began", async ({ page }) => {
  await page.goto("/components/column-picker");
  const heads = frame(page).locator("thead th:visible");
  await expect(heads).toHaveCount(4, { timeout: 20_000 });
  await expect(heads).toHaveCount(6);
  await page.goto("/components/table-footer");
  const says = frame(page).locator(".ui-dt-info");
  await expect(says).toHaveText("Showing 21–30 of 118 orders", { timeout: 20_000 });
  await expect(says).toHaveText("Showing 1–10 of 118 orders", { timeout: 10_000 });
});
