import { expect, test, type Page } from "@playwright/test";
import { DATA_TABLE } from "../src/lib/ui-theme/components/data-table";
import { watchErrors } from "./helpers";

const slow = expect.configure({ timeout: 20_000 });
const ORDERS = DATA_TABLE.examples.find((e) => e.id === "orders")!.html;
const CLIENT = DATA_TABLE.examples.find((e) => e.id === "client")!.html;
const PHONE = { width: 390, height: 844 };
const WIDE = { width: 1280, height: 800 };

/** A plain page as someone would make it: Bootstrap, ui.css, the copied HTML and ui.js. */
async function realPage(page: Page, body: string) {
  await page.goto("/ui.css");
  await page.setContent(
    `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css"><script src="/ui.js" defer></script></head><body class="p-3">${body}</body></html>`,
    { waitUntil: "load" },
  );
  // Nothing here should leave the page.
  await page.evaluate(() => document.addEventListener("submit", (e) => e.preventDefault(), true));
}

test("ticking rows: the bulk bar counts them and takes the toolbar's place; select all is half-ticked for some", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize(WIDE);
  await realPage(page, ORDERS);
  const toolbar = page.locator("[data-ui-toolbar]");
  const bulk = page.locator("[data-ui-bulk]");
  await expect(bulk).toBeHidden();
  await expect(toolbar).toBeVisible();
  await page.getByRole("checkbox", { name: "Select order #1052" }).check();
  await page.getByRole("checkbox", { name: "Select order #1049" }).check();
  await expect(bulk).toBeVisible();
  await expect(toolbar).toBeHidden();
  await expect(page.locator("[data-ui-bulk-count]")).toHaveText("2 selected");
  await expect(page.locator('tbody tr[aria-selected="true"]')).toHaveCount(2);
  const all = page.getByRole("checkbox", { name: "Select all orders on this page" });
  expect(await all.evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(true);
  await all.check();
  await expect(page.locator("[data-ui-bulk-count]")).toHaveText("5 selected");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.locator("[data-ui-bulk-count]")).toHaveText("5 selected, 5 not on this page");
  await page.getByRole("button", { name: "Previous page" }).click();
  await bulk.getByRole("button", { name: "Clear" }).click();
  await expect(bulk).toBeHidden();
  await expect(page.locator('tbody tr[aria-selected="true"]')).toHaveCount(0);
  // The row tick boxes belong to the bulk form, so its buttons send them.
  expect(await page.locator("[data-ui-select]").first().evaluate((el) => (el as HTMLInputElement).form?.id)).toBe("orders-bulk");
  expect(errors).toEqual([]);
});

test("menus: one open at a time, closed by Escape and a click elsewhere, and the last row's menu sits over the table", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await realPage(page, ORDERS);
  const status = page.locator("details", { has: page.locator("summary", { hasText: "Status" }) });
  await status.locator("summary").click();
  await expect(status).toHaveAttribute("open", "");
  const last = page.locator("tbody tr:not([hidden])").last();
  await last.scrollIntoViewIfNeeded();
  await last.locator('summary[aria-label="Actions for order #1045"]').click();
  // Opening the row menu closed the Status menu.
  await expect(status).not.toHaveAttribute("open", "");
  const edit = last.locator("a", { hasText: "Edit" });
  await expect(edit).toBeVisible();
  const box = (await edit.boundingBox())!;
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent?.trim(), [box.x + box.width / 2, box.y + box.height / 2])).toBe("Edit");
  await page.keyboard.press("Escape");
  await expect(last.locator("details")).not.toHaveAttribute("open", "");
  await expect(last.locator('summary[aria-label="Actions for order #1045"]')).toBeFocused();
  await status.locator("summary").click();
  await page.locator("h1, body").first().click({ position: { x: 5, y: 5 } });
  await expect(status).not.toHaveAttribute("open", "");
});

test("the column picker shows with ui.js, hides a column, and remembers it", async ({ page }) => {
  await page.setViewportSize(WIDE);
  await realPage(page, ORDERS);
  const picker = page.locator("[data-ui-columns]");
  await expect(picker).toBeVisible();
  await picker.locator("summary").click();
  await page.getByRole("checkbox", { name: "Payment" }).uncheck();
  await expect(page.locator('th[data-column="payment"]')).toBeHidden();
  await expect(page.locator("tbody tr").first().getByText("FPX")).toBeHidden();
  expect(await page.evaluate(() => Object.keys(localStorage).find((k) => k.startsWith("ui-columns:orders")))).toBeTruthy();
});

test("on a phone each order is a card: tick box, number and menu on the top line, the rest labelled", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize(PHONE);
  await realPage(page, ORDERS);
  const row = page.locator("tbody tr").first();
  await expect(row).toHaveCSS("display", "grid");
  const [tick, title, menu] = await Promise.all([row.locator("td").first().boundingBox(), row.locator("td").nth(1).boundingBox(), row.locator("td").last().boundingBox()]);
  expect(Math.abs(tick!.y - title!.y)).toBeLessThan(12);
  expect(Math.abs(menu!.y - title!.y)).toBeLessThan(12);
  expect(title!.x).toBeGreaterThan(tick!.x);
  expect(menu!.x).toBeGreaterThan(title!.x + 100);
  await expect(row.locator("td").nth(1)).toHaveCSS("font-weight", "600");
  expect(await row.locator('td[data-label="Total"]').evaluate((el) => getComputedStyle(el, "::before").content)).toBe('"Total"');
  // The page itself doesn't scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("client: a small table searches as you type and sorts numbers as numbers", async ({ page }) => {
  await page.setViewportSize(WIDE);
  await realPage(page, CLIENT);
  const names = page.locator("tbody tr:not([hidden]) .ui-person-text b");
  await expect(names).toHaveCount(4);
  await page.getByRole("searchbox", { name: "Search the team" }).fill("pack");
  await expect(names).toHaveText(["Daniel Tan", "Muhammad Hafiz"]);
  await page.getByRole("searchbox", { name: "Search the team" }).fill("nobody");
  await expect(page.locator("tbody")).toContainText("No people match your search or filters.");
  await page.getByRole("searchbox", { name: "Search the team" }).fill("");
  const sort = page.getByRole("button", { name: /Orders packed/ });
  await sort.click();
  await expect(names).toHaveText(["Priya Nair", "Aisyah Rahman", "Muhammad Hafiz", "Daniel Tan"]);
  await expect(page.locator("th", { has: sort })).toHaveAttribute("aria-sort", "ascending");
  await sort.click();
  await expect(names.first()).toHaveText("Daniel Tan");
  await expect(page.locator("th", { has: sort })).toHaveAttribute("aria-sort", "descending");
});

test("the copied table needs only ui.css and ui.js: search, filters, sorting, rows per page and pages, with nothing to send", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize(WIDE);
  await realPage(page, ORDERS);
  const address = page.url();
  const rows = page.locator("tbody tr:not([hidden])");
  const ids = rows.locator(".ui-cell-id");
  const info = page.locator(".ui-dt-info");
  await expect(info).toHaveText("Showing 1–5 of 12 orders");
  await expect(rows).toHaveCount(5);
  await page.getByRole("button", { name: "3", exact: true }).click();
  await expect(ids).toHaveText(["#1037", "#1035"]);
  await expect(page.locator('[aria-current="page"]')).toHaveText("3");

  // Money and dates by what they mean, not by their letters. Sorting starts at page 1.
  const total = page.getByRole("button", { name: "Total" });
  await total.click();
  await expect(ids.first()).toHaveText("#1037");
  await total.click();
  await expect(ids.first()).toHaveText("#1045");
  // The arrow is drawn on the button's own scale: on a wrong one it is a dot.
  expect(await total.locator("svg path").first().evaluate((p) => p.getBoundingClientRect().height)).toBeGreaterThan(4);
  const date = page.getByRole("button", { name: "Date" });
  await date.click();
  await expect(ids.first()).toHaveText("#1035");
  await expect(page.locator('th[data-column="total"]')).not.toHaveAttribute("aria-sort", /./);

  // Filters work as they are ticked, and show as chips.
  await page.locator("summary", { hasText: "Status" }).click();
  await page.getByRole("checkbox", { name: "Pending" }).check();
  await expect(info).toHaveText("Showing 1–2 of 2 orders");
  await page.getByRole("checkbox", { name: "Paid" }).check();
  await expect(info).toHaveText("Showing 1–5 of 6 orders");
  await expect(page.locator(".ui-dt-count")).toHaveText("2");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Remove Status: Pending" }).click();
  await expect(info).toHaveText("Showing 1–4 of 4 orders");
  await expect(page.locator(".ui-chip")).toHaveText(["Status: Paid"]);

  const search = page.getByRole("searchbox", { name: "Search orders" });
  await search.fill("zulaikha paid");
  await expect(ids).toHaveText(["#1035"]);
  await search.press("Enter");
  // Words in the row's menu and tick box aren't in the row.
  await search.fill("receipt");
  await expect(page.locator("tbody")).toContainText("No orders match your search or filters.");
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(info).toHaveText("Showing 1–5 of 12 orders");

  await page.getByRole("button", { name: /^Rows per page/ }).click();
  await page.getByRole("option", { name: "25" }).click();
  await expect(rows).toHaveCount(12);
  await expect(page.getByRole("navigation", { name: "Pages" })).toHaveCount(0);
  expect(page.url()).toBe(address);
  expect(errors).toEqual([]);
});

test("in the browser: rows added later join in, and the keyboard keeps its place in the pages", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await realPage(page, ORDERS);
  const rows = page.locator("tbody tr:not([hidden])");
  // As cards too, only this page's rows show.
  await expect(rows).toHaveCount(5);
  await expect(page.locator("tbody tr").nth(6)).toBeHidden();
  const next = page.getByRole("button", { name: "Next page" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ui-dt-info")).toHaveText("Showing 6–10 of 12 orders");
  await expect(next).toBeFocused();
  await page.evaluate(() => {
    const body = document.querySelector<HTMLTableSectionElement>("#orders tbody")!;
    body.append(body.rows[0].cloneNode(true));
  });
  await expect(page.locator(".ui-dt-info")).toHaveText("Showing 6–10 of 13 orders");
});

test.describe("with a paginator", () => {
  test.use({ serviceWorkers: "block" });

  /** What x-ui.data-table draws for a paginator, from a small server of our own. */
  const NAMES = ["Aisyah", "Daniel", "Hafiz", "Siti", "Farah", "Priya", "Lim"];
  const served = (url: URL) => {
    const q = url.searchParams.get("q") ?? "";
    const status = url.searchParams.getAll("status[]");
    const desc = url.searchParams.get("direction") === "desc";
    const no = Number(url.searchParams.get("page") ?? 1);
    const found = NAMES.map((name, i) => ({ name, status: i % 2 ? "Paid" : "Pending" })).filter((o) => o.name.toLowerCase().includes(q.toLowerCase()) && (!status.length || status.includes(o.status)));
    if (url.searchParams.get("sort")) found.sort((a, b) => a.name.localeCompare(b.name) * (desc ? -1 : 1));
    const link = (extra: Record<string, string>) => {
      const p = new URLSearchParams(url.search);
      p.delete("page");
      for (const [k, v] of Object.entries(extra)) p.set(k, v);
      return `/probe.html?${p}`.replace(/&/g, "&amp;");
    };
    const sorted = url.searchParams.get("sort");
    return `<!doctype html><link rel="stylesheet" href="/ui.css"><script src="/ui.js" defer></script><h1>${Math.random()}</h1>
<div class="ui-dt" id="orders" data-ui-dt="server" data-ui-noun="orders">
  <form id="orders-find" method="get" action="/probe.html" class="ui-dt-toolbar" data-ui-toolbar>
    ${sorted ? `<input type="hidden" name="sort" value="${sorted}"><input type="hidden" name="direction" value="${desc ? "desc" : "asc"}">` : ""}
    <label for="q">Search</label><input type="search" id="q" name="q" value="${q}">
    <details class="ui-dt-menu" data-ui-menu><summary>Status${status.length ? ` <span class="ui-dt-count">${status.length}</span>` : ""}</summary><div class="ui-dt-pop"><fieldset><legend>Status</legend>
      ${["Paid", "Pending"].map((s) => `<label><input type="checkbox" name="status[]" value="${s}"${status.includes(s) ? " checked" : ""}> ${s}</label>`).join("")}</fieldset><button type="submit">Apply</button></div></details>
  </form>
  ${q ? `<div class="ui-dt-chips"><span class="ui-chip">Search: <b>${q}</b><a href="/probe.html" aria-label="Remove Search: ${q}">x</a></span></div>` : ""}
  <div data-ui-mobile="cards"><div class="ui-table-wrap"><table class="ui-table"><thead><tr><th data-column="name"${sorted ? ` aria-sort="${desc ? "descending" : "ascending"}"` : ""}><a href="${link({ sort: "name", direction: sorted && !desc ? "desc" : "asc" })}" class="ui-table-sort">Name</a></th><th>Status</th></tr></thead>
  <tbody>${found.slice((no - 1) * 3, no * 3).map((o) => `<tr><td class="name">${o.name}</td><td>${o.status}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="ui-dt-foot"><p class="ui-dt-info">${found.length} orders</p>${found.length > 3 ? `<nav aria-label="Pages"><ul class="ui-pagination">${[1, 2, 3].slice(0, Math.ceil(found.length / 3)).map((n) => (n === no ? `<li><span class="ui-page" aria-current="page">${n}</span></li>` : `<li><a class="ui-page" href="${link({ page: String(n) })}">${n}</a></li>`)).join("")}</ul></nav>` : ""}</div>
</div>`;
  };

  test("search, filters, sorting and pages change only the table, and the address follows", async ({ page }) => {
    const errors = watchErrors(page);
    await page.route("**/probe.html*", (r) => r.fulfill({ contentType: "text/html", body: served(new URL(r.request().url())) }));
    await page.goto("/probe.html");
    const names = page.locator("td.name");
    const same = await page.locator("h1").textContent();
    await page.getByRole("link", { name: "2", exact: true }).click();
    await expect(names).toHaveText(["Siti", "Farah", "Priya"]);
    await expect(page).toHaveURL(/page=2$/);

    await page.getByRole("link", { name: "Name" }).click();
    await expect(names).toHaveText(["Aisyah", "Daniel", "Farah"]);
    await expect(page.getByRole("link", { name: "Name" })).toBeFocused();
    await expect(page.locator("th").first()).toHaveAttribute("aria-sort", "ascending");

    // The next search keeps the sort. No button, no Enter, and typing goes on.
    const search = page.getByRole("searchbox");
    await search.pressSequentially("a", { delay: 20 });
    await expect(page.locator(".ui-dt-info")).toHaveText("5 orders");
    await expect(page).toHaveURL(/\?sort=name&direction=asc&q=a$|q=a/);
    expect(new URL(page.url()).searchParams.get("sort")).toBe("name");
    await expect(search).toBeFocused();
    await expect(page.getByRole("button", { name: "Apply" })).toHaveCount(0);
    await page.locator("summary").click();
    await page.getByRole("checkbox", { name: "Paid" }).check();
    await expect(names).toHaveText(["Daniel", "Priya"]);
    await expect(page.locator(".ui-dt-count")).toHaveText("1");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Remove Search: a" }).click();
    await expect(page.locator(".ui-dt-info")).toHaveText("7 orders");
    await expect(search).toHaveValue("");
    await expect(page.getByRole("checkbox", { name: "Paid", includeHidden: true })).not.toBeChecked();
    // Never a new page.
    expect(await page.locator("h1").textContent()).toBe(same);
    expect(errors).toEqual([]);
  });

  test("an answer without the table opens as a normal page", async ({ page }) => {
    await page.route("**/probe.html*", (r) => r.fulfill({ contentType: "text/html", body: r.request().url().includes("page=2") ? "<h1>Sign in</h1>" : served(new URL(r.request().url())) }));
    await page.goto("/probe.html");
    await page.getByRole("link", { name: "2", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});

test("the Data table page and the Table parts group", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize(WIDE);
  await page.goto("/components/data-table");
  await expect(page.getByRole("heading", { name: /Data table/, level: 1 })).toBeVisible();
  const frame = page.frameLocator('iframe[title="Preview of Data table: Orders"]');
  await slow(frame.locator("[data-ui-columns]")).toBeVisible();
  await frame.getByRole("checkbox", { name: "Select order #1052" }).check();
  await expect(frame.locator("[data-ui-bulk-count]")).toHaveText("1 selected");
  const nav = page.getByRole("navigation", { name: "Components" });
  await expect(nav.getByText("Table parts")).toBeVisible();
  await nav.locator("summary", { hasText: "Table parts" }).click();
  await nav.getByRole("link", { name: /Table toolbar/ }).click();
  await expect(page.getByRole("heading", { name: /Table toolbar/, level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("with tick boxes, fewer columns puts its button in the first real cell, and scroll keeps the tick box and the number in place", async ({ page }) => {
  await page.setViewportSize(PHONE);
  // The copied HTML already says which columns matter less (data-priority).
  await realPage(page, ORDERS.replace('data-ui-mobile="cards"', 'data-ui-mobile="columns"'));
  const row = page.locator("tbody tr").first();
  const more = row.getByRole("button", { name: "Show more: #1052" });
  await expect(more).toBeVisible();
  expect(await more.evaluate((el) => (el.parentElement as HTMLTableCellElement).cellIndex)).toBe(1);
  await more.click();
  await expect(page.locator("tr.ui-table-details dt")).toHaveText(["Date", "Status", "Payment"]);

  await realPage(page, ORDERS.replace('data-ui-mobile="cards"', 'data-ui-mobile="scroll"'));
  const wrap = page.locator(".ui-table-wrap");
  const [tick, number] = [page.locator("tbody tr").first().locator("td").first(), page.locator("tbody tr").first().locator("td").nth(1)];
  const [a, b] = [(await tick.boundingBox())!, (await number.boundingBox())!];
  await wrap.evaluate((el) => el.scrollTo({ left: 200 }));
  await expect(wrap).toHaveAttribute("data-ui-scrolled", "");
  expect(Math.abs((await tick.boundingBox())!.x - a.x)).toBeLessThan(2);
  expect(Math.abs((await number.boundingBox())!.x - b.x)).toBeLessThan(2);
});
