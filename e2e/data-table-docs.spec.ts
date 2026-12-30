import { expect, test, type Page } from "@playwright/test";
import { watchErrors } from "./helpers";

// The table at the top of /components/data-table: everything here is clicked inside its preview frame.
const slow = expect.configure({ timeout: 20_000 });

async function open(page: Page) {
  await page.goto("/components/data-table");
  const box = page.getByRole("region", { name: "Try the data table" });
  const frame = page.frameLocator('iframe[title="Preview of Data table: Orders"]');
  const rows = frame.locator("tbody tr:not([hidden])");
  await slow(rows).toHaveCount(5);
  return { box, frame, rows, info: frame.locator(".ui-dt-info"), first: rows.locator(".ui-cell-id").first() };
}

test("pages, sorting, rows per page, filters and search work inside the preview, with nothing to send", async ({ page }) => {
  // Tall enough that nothing scrolls under the page's sticky bar while the test clicks.
  await page.setViewportSize({ width: 1280, height: 1800 });
  const errors = watchErrors(page);
  const { frame, rows, info, first } = await open(page);
  await expect(first).toHaveText("#1052");
  await expect(info).toHaveText("Showing 1–5 of 12 orders");

  await frame.getByRole("button", { name: "2", exact: true }).click();
  await expect(info).toHaveText("Showing 6–10 of 12 orders");
  await frame.getByRole("button", { name: "Next page" }).click();
  await expect(info).toHaveText("Showing 11–12 of 12 orders");

  await frame.getByRole("button", { name: "Total" }).click();
  await expect(frame.locator('th[data-column="total"]')).toHaveAttribute("aria-sort", "ascending");
  await expect(first).toHaveText("#1037");

  // Rows per page is our own select menu, not the browser's list.
  await frame.getByRole("button", { name: /^Rows per page/ }).click();
  await frame.getByRole("option", { name: "25" }).click();
  await expect(rows).toHaveCount(12);
  await expect(frame.getByRole("navigation", { name: "Pages" })).toHaveCount(0);

  await expect(frame.getByRole("button", { name: "Apply" })).toHaveCount(0);
  await frame.locator("summary", { hasText: "Status" }).click();
  await frame.getByRole("checkbox", { name: "Pending" }).check();
  await expect(rows).toHaveCount(2);
  await expect(frame.locator(".ui-dt-count")).toHaveText("1");
  await frame.getByRole("button", { name: "Clear filters" }).click();
  await expect(info).toHaveText("Showing 1–12 of 12 orders");

  const search = frame.getByRole("searchbox", { name: "Search orders" });
  await search.fill("nobody");
  await expect(frame.getByText("No orders match your search or filters.")).toBeVisible();
  // Enter would send the form, which the preview can't do.
  await search.press("Enter");
  await frame.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(rows).toHaveCount(12);
  await expect(search).toHaveValue("");

  // Links that would leave the page still don't.
  await frame.getByRole("link", { name: "New order" }).click();
  await expect(rows).toHaveCount(12);
  expect(errors).toEqual([]);
});

test("the column picker and the bulk bar work, and keep working as the rows change", async ({ page }) => {
  const errors = watchErrors(page);
  const { frame, info } = await open(page);
  await frame.locator("summary", { hasText: "Columns" }).click();
  await frame.getByRole("checkbox", { name: "Payment" }).uncheck();
  await expect(frame.locator('th[data-column="payment"]')).toBeHidden();
  await frame.getByRole("button", { name: "2", exact: true }).click();
  await expect(info).toHaveText("Showing 6–10 of 12 orders");
  await expect(frame.locator("tbody tr:not([hidden]) .ui-cell-muted").first()).toBeHidden();

  await frame.getByRole("checkbox", { name: /^Select order/ }).first().check();
  await expect(frame.locator("[data-ui-bulk-count]")).toHaveText("1 selected");
  await frame.getByRole("button", { name: "Delete" }).click();
  await expect(info).toHaveText("Showing 6–10 of 11 orders");
  await expect(frame.locator("[data-ui-bulk]")).toBeHidden();
  await expect(frame.locator("[data-ui-toolbar]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the choices change the layout, the state shown and the code", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  const errors = watchErrors(page);
  const { box, frame, rows, info } = await open(page);
  const layout = frame.locator("[data-ui-mobile]");

  await box.getByRole("button", { name: "Scroll" }).click();
  await expect(layout).toHaveAttribute("data-ui-mobile", "scroll");
  await expect(box.getByRole("button", { name: "Phone", exact: true })).toHaveAttribute("aria-pressed", "true");

  await box.getByRole("button", { name: "Fewer columns" }).click();
  await expect(layout).toHaveAttribute("data-ui-mobile", "columns");
  await expect(frame.locator('th[data-column="payment"]')).toBeHidden();
  await expect(frame.locator(".ui-table-more").first()).toBeVisible();
  // What's left fits the phone: nothing to scroll sideways.
  await expect.poll(() => frame.locator("table").evaluate((t) => t.scrollWidth - t.parentElement!.clientWidth)).toBeLessThanOrEqual(0);

  await box.getByRole("button", { name: "Compact" }).click();
  await expect(frame.locator("table")).toHaveClass(/ui-table-compact/);

  await box.getByRole("button", { name: "Loading" }).click();
  await expect(frame.locator(".ui-skeleton").first()).toBeVisible();
  await box.getByRole("button", { name: "No orders" }).click();
  await expect(frame.getByText("No orders yet.")).toBeVisible();
  await expect(info).toHaveText("0 orders");

  // Back to the orders, and the table still works.
  await box.getByRole("button", { name: "Orders", exact: true }).click();
  await expect(rows).toHaveCount(5);
  await frame.getByRole("button", { name: "Next page" }).click();
  await expect(info).toHaveText("Showing 6–10 of 12 orders");

  await box.getByRole("button", { name: "Blade", exact: true }).click();
  await expect(box.locator("pre")).toContainText('mobile="columns" compact');
  expect(errors).toEqual([]);
});

test("the steps: the files in a folder of your own, a list from the route, and a table that works", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  const errors = watchErrors(page);
  await page.goto("/components/data-table");
  const steps = page.locator("#setup");
  await steps.getByRole("button", { name: "Blade", exact: true }).click();
  await expect(steps.getByRole("heading", { level: 3 })).toHaveText(["Link ui.css and ui.js once", "Save the data table", "Send your list to the page", "Write it in your page"]);
  await steps.getByRole("textbox", { name: "Your folder" }).fill("shop");
  await expect(steps.locator("pre").last()).toContainText("<x-shop.data-table");
  // One line for the page's list, and no search or page number in it.
  await expect(steps.locator("pre", { hasText: "Route::get" })).not.toContainText(/paginate|request/i);
  const [zip] = await Promise.all([page.waitForEvent("download"), steps.getByRole("button", { name: /Download all \d+ files/ }).click()]);
  expect(zip.suggestedFilename()).toBe("data-table-files.zip");

  await steps.locator(".cx-result").scrollIntoViewIfNeeded();
  const frame = page.frameLocator('iframe[title="Data table on your page"]');
  await slow(frame.locator("tbody tr:not([hidden])")).toHaveCount(5);
  // It is wide enough here to be a table, not cards.
  await expect(frame.locator("thead")).toBeVisible();
  expect(errors).toEqual([]);
});

test("on a phone, a layout choice applies without shrinking the preview or scrolling the page sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const { box, frame } = await open(page);
  const width = () => frame.locator("body").evaluate((body) => body.ownerDocument.defaultView!.innerWidth);
  const before = await width();
  await box.getByRole("button", { name: "Scroll" }).click();
  await expect(frame.locator("[data-ui-mobile]")).toHaveAttribute("data-ui-mobile", "scroll");
  expect(await width()).toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test.describe("on a page of your own", () => {
  // The site's offline worker would answer for the test page.
  test.use({ serviceWorkers: "block" });

  // A table made before 2.14 has neither "client" nor "server": it still sends its form.
  test("choosing rows per page sends an older table's form", async ({ page }) => {
    const html = `<!doctype html><link rel="stylesheet" href="/ui.css"><script src="/ui.js" defer></script>
<div class="ui-dt" id="orders" data-ui-dt>
  <form id="orders-find" action="/probe.html" data-ui-toolbar><input type="hidden" name="sort" value="total"></form>
  <div class="ui-dt-foot"><div class="ui-dt-per"><label for="orders-per-page">Rows per page</label>
    <select id="orders-per-page" name="per_page" form="orders-find" class="ui-input ui-input-sm" data-ui-select data-ui-autosubmit><option>10</option><option>25</option></select>
  </div></div>
</div>`;
    await page.route("**/probe.html*", (r) => r.fulfill({ contentType: "text/html", body: html }));
    await page.goto("/probe.html");
    await page.getByRole("button", { name: /^Rows per page/ }).click();
    await page.getByRole("option", { name: "25" }).click();
    await expect(page).toHaveURL(/probe\.html\?sort=total&per_page=25$/);
  });
});
