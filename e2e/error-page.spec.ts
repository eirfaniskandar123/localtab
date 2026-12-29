import { expect, test, type Page } from "@playwright/test";

/** Opens a page through a link while its code file can't load, which is what a lost connection or a release does. */
async function lose(page: Page, from: string, to: string, offline: boolean) {
  let loads = 0;
  page.on("load", () => loads++);
  await page.route(`**/_next/static/chunks/app${to}/page-*.js`, (r) => r.abort());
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
    await page.unroute(`**/_next/static/chunks/app${to}/page-*.js`);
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
