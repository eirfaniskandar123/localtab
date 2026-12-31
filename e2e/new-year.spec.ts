/** The pages are made once and read later. A year on, the text they start with has to be the text they were made with. */
import { expect, test } from "@playwright/test";

/** Not all of them: neighbours in the list are alike. */
const EVERY = 7;
test("pages start the same in another year, and then show that year", async ({ page, request }) => {
  test.setTimeout(240_000);
  const map = await (await request.get("/sitemap.xml")).text();
  const paths = [...map.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/").filter((_, i) => i % EVERY === 0);
  expect(paths.length).toBeGreaterThan(20);
  const wrong: string[] = [];
  let path = "";
  page.on("pageerror", (e) => wrong.push(`${path}: ${e.message.slice(0, 120)}`));
  await page.clock.setFixedTime(new Date(2031, 0, 1, 9, 0));
  for (path of paths) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    // Only the browser writes the visitor's own year, so by then the page is running.
    await expect(page.getByText("© 2031 LocalTab").first(), path).toBeAttached({ timeout: 20_000 });
  }
  expect(wrong).toEqual([]);
});
