import { expect, test } from "@playwright/test";

// The preview frames run no scripts, so the browser logs an error for anything that asks to.
// Recording is off here: the trace puts its own script into every frame, which logs the same message.
test.use({ trace: "off" });

test("loading the data table previews asks for nothing the sandbox blocks", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (m) => /Blocked (script|form)/.test(m.text()) && blocked.push(m.text()));
  await page.goto("/components/data-table");
  for (const [place, title] of [["#playground", "Preview of Data table: Orders"], ["#setup .cx-result", "Data table on your page"]]) {
    await page.locator(place).scrollIntoViewIfNeeded();
    // Looked at from this page, without Playwright reaching into the frame.
    await page.waitForFunction((t) => !!document.querySelector<HTMLIFrameElement>(`iframe[title="${t}"]`)?.contentDocument?.querySelector("tbody tr"), title, { timeout: 20_000 });
  }
  await page.waitForTimeout(500);
  expect(blocked).toEqual([]);
});

test("only the library's own examples are without a sandbox: Theme Builder's frames run no scripts", async ({ page }) => {
  await page.goto("/theme-builder");
  const frames = page.locator("iframe[title]");
  await expect(frames.first()).toBeAttached({ timeout: 20_000 });
  for (const f of await frames.all()) if (await f.getAttribute("srcdoc")) await expect(f).toHaveAttribute("sandbox", "allow-same-origin");
});
