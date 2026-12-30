import { expect, test, type Page } from "@playwright/test";

/** Opens a page through a link while its code file can't load, which is what a lost connection or a release does. */
async function lose(page: Page, from: string, to: string, offline: boolean) {
  let loads = 0;
  page.on("load", () => loads++);
  // The folder in brackets is only for the layout that some pages share, so it isn't in their address.
  const file = (url: URL) => decodeURIComponent(url.pathname).replace(/\/\([a-z]+\)/, "").includes(`/_next/static/chunks/app${to}/page-`);
  await page.route(file, (r) => r.abort());
  await page.goto(from);
  await page.waitForLoadState("networkidle");
  // Playwright's own offline switch would also stop the page's data, and then the browser shows its own "no internet" page.
  if (offline) await page.evaluate(() => Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true }));
  loads = 0;
  await page.evaluate((href) => document.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)!.click(), to);
  return () => loads;
}

for (const [from, to] of [
  ["/", "/about"],
  ["/components", "/components/whats-new"],
]) {
  test(`error page without internet, on ${to}: says so, doesn't reload, and has one bar and one footer`, async ({ page }) => {
    const loads = await lose(page, from, to, true);
    await expect(page.getByRole("heading", { level: 1, name: "You're offline" })).toBeVisible();
    for (const part of ["header", "main", "footer", "h1"]) await expect(page.locator(part), part).toHaveCount(1);
    for (const width of [360, 820, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
      await expect(page.getByRole("button", { name: "Try again" })).toBeInViewport();
    }
    expect(loads()).toBe(0);
    // It opens by itself when the connection is back.
    await page.unrouteAll();
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect.poll(loads).toBe(1);
    await expect(page.getByRole("heading", { name: "You're offline" })).toHaveCount(0);
  });
}

test("error page with internet: loads the page again once, and says what to do when that was tried already", async ({ page }) => {
  const loads = await lose(page, "/", "/about", false);
  // The second time, the page itself opens: its text doesn't need the missing file.
  await expect(page.getByRole("heading", { level: 1, name: "About LocalTab" })).toBeVisible();
  await expect.poll(loads).toBe(1);

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/about"]')!.click());
  await expect(page.getByRole("heading", { level: 1, name: "This page didn't load" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload page" })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(loads()).toBe(2);
  await page.getByRole("link", { name: "Go to the homepage" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Free tools/ })).toBeVisible();
});

test("the old service worker removes itself and its copies, and nothing else", async ({ page }) => {
  const sw = await page.request.get("/sw.js");
  expect(sw.headers()["cache-control"]).toContain("no-cache");
  await page.goto("/about");
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r))).toBe(false);
  let loads = 0;
  page.on("load", () => loads++);
  await page.evaluate(async () => {
    localStorage.setItem("keep", "yes");
    await caches.open("pt-pages-v3");
    await caches.open("pt-static-v3");
    await caches.open("other");
    await navigator.serviceWorker.register("/sw.js");
  });
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(["other"]);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r))).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem("keep"))).toBe("yes");
  expect(loads).toBe(0);
});

test.describe("the internet drops while a tool is open", () => {
  const cases: [string, { name: string; mimeType: string; buffer: Buffer }][] = [
    ["merge-pdf", { name: "letter.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }],
    ["pdf-to-jpg", { name: "letter.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }],
    ["clean-word", { name: "letter.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("PK") }],
    ["combine-excel", { name: "sales.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from("PK") }],
  ];
  for (const [slug, file] of cases) {
    test(`${slug} says so, doesn't blame the file, and works again afterwards`, async ({ page, context }) => {
      const res = await page.goto(`/${slug}`);
      expect(res!.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      await context.setOffline(true);
      const input = page.locator("main input[type=file]").first();
      await input.setInputFiles(file);
      const notice = page.getByRole("alert").filter({ hasText: "You're offline. Connect to the internet, then try again." });
      await expect(notice).toBeVisible();
      await expect(page.getByRole("main").getByText(/the tool needs the internet for this/).first()).toBeVisible();
      await page.setViewportSize({ width: 360, height: 740 });
      const box = (await notice.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(8);
      expect(box.x + box.width).toBeLessThanOrEqual(352);

      // Back online the notice goes, and the same page now judges the file itself: this one really is broken.
      await context.setOffline(false);
      await expect(notice).toHaveCount(0);
      await page.locator("main input[type=file]").first().setInputFiles(file);
      await expect(page.getByRole("main").getByText(/doesn(’|')t open as/).first()).toBeVisible();
    });
  }

  test("after a release, an open tab offers to reload", async ({ page }) => {
    await page.goto("/clean-word");
    await page.waitForLoadState("networkidle");
    await page.route("**/_next/static/chunks/*.js", (r) => r.fulfill({ status: 404, body: "" }));
    await page.locator("main input[type=file]").first().setInputFiles(cases[2][1]);
    const notice = page.getByRole("alert").filter({ hasText: "LocalTab was updated. Reload the page" });
    await expect(notice.getByRole("button", { name: "Reload page" })).toBeVisible();
    await notice.getByRole("button", { name: "Close this message" }).click();
    await expect(notice).toHaveCount(0);
  });
});
