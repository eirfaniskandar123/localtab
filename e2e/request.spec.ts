import { expect, type Page, test } from "@playwright/test";
import { watchErrors } from "./helpers";

// The sending itself is answered by the test: a test run never emails anyone.
const foot = (page: Page) => page.getByRole("contentinfo");
const words = (page: Page) => foot(page).getByLabel("What should it do?");
const send = (page: Page) => foot(page).getByRole("button", { name: "Send request" });
async function open(page: Page) {
  await page.goto("/");
  await expect(async () => {
    if (!(await foot(page).getByRole("dialog").count())) await foot(page).getByRole("button", { name: "Request a tool" }).click();
    await expect(foot(page).getByRole("dialog", { name: "Tool request" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(words(page)).toBeFocused();
}
/** Answers the form's request with this status, and keeps what was posted. */
async function answer(page: Page, status: number) {
  const posted: unknown[] = [];
  await page.route("**/api/request", (route) => {
    posted.push(route.request().postDataJSON());
    return route.fulfill({ status, contentType: "application/json", body: status === 200 ? '{"ok":true}' : '{"error":"x"}' });
  });
  return posted;
}

test("asking for a tool sends it from the page", async ({ page }) => {
  const errors = watchErrors(page);
  const posted = await answer(page, 200);
  await open(page);
  await send(page).click();
  await expect(foot(page).getByText("Write what the tool should do first.")).toBeVisible();
  await expect(words(page)).toBeFocused();
  await words(page).fill("Read a gas meter & save 50%");
  await foot(page).getByLabel(/Your email/).fill("not an address");
  await send(page).click();
  await expect(foot(page).getByText("Check the email address, or leave it empty.")).toBeVisible();
  await expect(foot(page).getByLabel(/Your email/)).toBeFocused();
  expect(posted).toEqual([]);
  await foot(page).getByLabel(/Your email/).fill("person@example.org");
  await send(page).click();
  await expect(foot(page).getByText("Sent. Thank you for the idea.")).toBeVisible();
  await expect(words(page)).toHaveValue("");
  expect(posted).toEqual([{ text: "Read a gas meter & save 50%", email: "person@example.org", trap: "" }]);
  expect(errors).toEqual([]);
});

test("when sending fails the words stay, and an email can be written instead", async ({ page }) => {
  await answer(page, 503);
  const mails: string[] = [];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  cdp.on("Page.frameRequestedNavigation", (e) => e.url.startsWith("mailto:") && mails.push(e.url));
  await open(page);
  await words(page).fill("Read a gas meter & save 50%");
  await send(page).click();
  await expect(foot(page).getByText("It didn't send. Your text is still here.")).toBeVisible();
  await expect(words(page)).toHaveValue("Read a gas meter & save 50%");
  await foot(page).getByRole("button", { name: "write an email" }).click();
  await expect(foot(page).getByText("Press Send there.")).toBeVisible();
  await expect.poll(() => mails).toEqual(["mailto:hello@localtab.cc?subject=Tool%20request&body=Read%20a%20gas%20meter%20%26%20save%2050%25"]);
});

test("sending too often says to wait", async ({ page }) => {
  await answer(page, 429);
  await open(page);
  await words(page).fill("Again");
  await send(page).click();
  await expect(foot(page).getByText("Wait a minute, then try again.")).toBeVisible();
  await expect(words(page)).toHaveValue("Again");
});

test("the request address turns away what isn't the site's own form, and other addresses still serve the site", async ({ request, baseURL }) => {
  const post = (origin: string, data: object) => request.post("/api/request", { headers: { origin }, data });
  const stranger = await post("https://elsewhere.example", { text: "x" });
  expect([stranger.status(), await stranger.json()]).toEqual([403, { error: "origin" }]);
  const empty = await post(baseURL!, { text: " " });
  expect([empty.status(), await empty.json()]).toEqual([400, { error: "empty" }]);
  expect((await request.get("/api/request")).status()).toBe(405);
  for (const path of ["/api/nothing", "/no-such-page"]) {
    const missing = await request.get(path);
    expect(missing.status()).toBe(404);
    expect(await missing.text()).toContain("Page not found");
    expect(missing.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  }
});

for (const [width, height] of [
  [360, 640],
  [667, 375],
])
  test(`the request form fits ${width} by ${height}, and its button can be reached`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await answer(page, 200);
    await open(page);
    const box = (await foot(page).getByRole("dialog").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await words(page).fill("A tool");
    await send(page).click();
    await expect(foot(page).getByText("Sent. Thank you for the idea.")).toBeVisible();
  });
