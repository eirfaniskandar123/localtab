import { expect, type Page, test } from "@playwright/test";
import { drop, pngWithBox, watchErrors } from "./helpers";

/** The folder that is open on the homepage. */
const openFolder = (page: Page) => page.locator(".home-folder.is-open");

/** Points at a folder until the page is running and opens it. Only a mouse that moves opens one, so each try starts elsewhere. */
const pointAt = (page: Page, name: string) =>
  expect(async () => {
    await page.getByRole("heading", { level: 1 }).hover();
    await page.locator(".home-folder").filter({ has: page.getByRole("link", { name: new RegExp(`^${name}, \\d+ tools$`) }) }).hover({ position: { x: 30, y: 150 } });
    await expect(openFolder(page).getByRole("link", { name: new RegExp(`^${name}, `) })).toBeAttached({ timeout: 1000 });
  }).toPass();

test("home: pointing at a folder opens it, and its tools lead on", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Free tools that work right here in this tab" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose files" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
  // The folders are the menu here, so the bar has no section names.
  await expect(page.getByRole("banner").getByRole("link")).toHaveCount(1);
  // The page has no colour of its own until a folder opens.
  const colour = () => page.locator(".home-behind").first().evaluate((c) => [...(c as HTMLCanvasElement).getContext("2d")!.getImageData(3, 3, 1, 1).data]);
  await expect.poll(async () => (await colour())[3]).toBeLessThan(40);
  await pointAt(page, "Image tools");
  await expect.poll(async () => (await colour())[3]).toBe(255);
  await expect(openFolder(page).getByRole("link", { name: "HEIC to JPG" })).toHaveAttribute("href", "/heic-to-jpg");
  await expect(openFolder(page).getByRole("link", { name: /^Image tools, \d+ tools$/ })).toHaveAttribute("href", "/image-tools");
  await page.locator(".home-folder").nth(6).hover({ position: { x: 30, y: 150 } });
  await expect(openFolder(page).getByRole("link", { name: "Combine Excel files" })).toBeVisible();
  // It closes when the mouse leaves, and none opens by itself.
  await openFolder(page).getByRole("link", { name: "Combine Excel files" }).hover();
  await page.waitForTimeout(600);
  await expect(openFolder(page)).toHaveCount(1);
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(openFolder(page)).toHaveCount(0);
  await page.waitForTimeout(1500);
  await expect(openFolder(page)).toHaveCount(0);
  // On a slow computer the folder can still be opening. A click then scrolls the page, and the folder closes because the mouse left it.
  await expect(async () => {
    await page.getByRole("heading", { level: 1 }).hover();
    await page.locator(".home-folder").nth(6).hover({ position: { x: 30, y: 150 } });
    await openFolder(page).getByRole("link", { name: "Combine Excel files" }).click({ timeout: 3000 });
  }).toPass();
  await expect(page).toHaveURL(/\/combine-excel$/);
  await expect(page.getByRole("heading", { level: 1, name: "Combine Excel files" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("home: a file opens its folder, even with the mouse resting on another, and goes along to the tool", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await pointAt(page, "PDF tools");
  await page.locator(".home-folder").last().hover({ position: { x: 60, y: 150 } });
  await expect(openFolder(page).getByRole("link", { name: "Citation generator" })).toBeVisible();
  await drop(page, [pngWithBox("photo.png")]);
  await expect(openFolder(page).getByText("For photo.png")).toBeVisible();
  await page.waitForTimeout(700);
  await expect(openFolder(page).getByText("For photo.png")).toBeVisible();
  // It stays open for the file when the mouse goes elsewhere.
  await page.getByRole("heading", { level: 1 }).hover();
  await page.waitForTimeout(600);
  await expect(openFolder(page).getByText("For photo.png")).toBeVisible();
  await openFolder(page).getByRole("button", { name: /^All \d+ tools for this file$/ }).click();
  await expect(page.getByRole("dialog")).toContainText("What do you want to do with it?");
  await page.keyboard.press("Escape");
  await openFolder(page).getByRole("link", { name: "Compress image" }).click();
  await expect(page).toHaveURL(/\/compress-image$/);
  await expect(page.getByRole("main").getByText("photo.png").first()).toBeVisible();
});

test("home: files held over the page open their folder before they are dropped, and arrow keys move along the folders", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await pointAt(page, "PDF tools");
  const hold = (name: string, type: string) =>
    page.locator("main").evaluate(
      (el, [n, t]) => {
        const data = new DataTransfer();
        data.items.add(new File(["x"], n, { type: t }));
        el.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: data }));
      },
      [name, type],
    );
  await hold("clip.mp4", "video/mp4");
  await expect(page.getByText("Let go to open Media tools")).toBeVisible();
  await expect(openFolder(page).getByRole("link", { name: /^Media tools, / })).toBeAttached();
  // Carried off the page again, the folder closes.
  await expect(page.locator("[data-drop-here]")).toHaveCount(0);
  await expect(openFolder(page)).toHaveCount(0);
  // A type the browser doesn't tell gets the plain sign.
  await hold("a.xyz", "");
  await expect(page.getByText("Drop to see what you can do with it")).toBeVisible();

  await page.getByRole("link", { name: /^PDF tools, / }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("link", { name: /^Bootstrap\+/ }).and(page.locator(".home-hit"))).toBeFocused();
  await expect(openFolder(page).getByRole("link", { name: "Theme Builder" })).toBeVisible();
});

test("home: the folder in the footer moves while it is on the screen, and waits while someone writes", async ({ page }) => {
  await page.goto("/");
  const foot = page.getByRole("contentinfo");
  const tab = foot.locator(".hop-tab");
  const at = () => tab.evaluate((el) => Math.round(el.getBoundingClientRect().x));
  const home = await at();
  await expect(foot.locator(".foot-paper[data-out]")).toHaveCount(1);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(at).not.toBe(home);
  // The page ends with it.
  expect(await foot.evaluate((f) => Math.round(document.documentElement.scrollHeight - scrollY - f.getBoundingClientRect().bottom))).toBeLessThanOrEqual(1);
  await foot.getByRole("button", { name: "Request a tool" }).click();
  await foot.getByLabel("What should it do?").fill("Read a gas meter from a photo");
  await expect(foot.locator(".foot-paper[data-out]")).toHaveText("Read a gas meter from a photo");
  // The hop that was on its way still lands.
  await page.waitForTimeout(900);
  const rest = await at();
  await page.waitForTimeout(1500);
  expect(await at()).toBe(rest);

  await expect(foot.getByRole("link")).toHaveText(["Guides", "About", "Contact", "Privacy", "Terms"]);
  // Closed again, the papers go on. What was written is kept.
  await page.keyboard.press("Escape");
  await expect(foot.getByLabel("What should it do?")).toHaveCount(0);
  await expect.poll(at).not.toBe(rest);
  await foot.getByRole("button", { name: "Request a tool" }).click();
  await expect(foot.getByLabel("What should it do?")).toHaveValue("Read a gas meter from a photo");
  await expect(foot).toContainText(`© ${new Date().getFullYear()} LocalTab`);
  await expect(foot).not.toContainText("Bootstrap");
});

test("home: asking for a tool opens an email with the words in it", async ({ page }) => {
  await page.goto("/");
  const foot = page.getByRole("contentinfo");
  const mails: string[] = [];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  cdp.on("Page.frameRequestedNavigation", (e) => e.url.startsWith("mailto:") && mails.push(e.url));
  await expect(async () => {
    if (!(await foot.getByRole("dialog").count())) await foot.getByRole("button", { name: "Request a tool" }).click();
    await expect(foot.getByRole("dialog", { name: "Tool request" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(foot.getByLabel("What should it do?")).toBeFocused();
  await foot.getByRole("button", { name: "Write the email" }).click();
  await expect(foot.getByText("Write what the tool should do first.")).toBeVisible();
  await expect(foot.getByLabel("What should it do?")).toBeFocused();
  await foot.getByLabel("What should it do?").fill("Read a gas meter & save 50%");
  await foot.getByRole("button", { name: "Write the email" }).click();
  await expect(foot.getByText("Press Send there.")).toBeVisible();
  await expect.poll(() => mails).toEqual(["mailto:hello@localtab.cc?subject=Tool%20request&body=Read%20a%20gas%20meter%20%26%20save%2050%25"]);
});

test("home: the bar comes back at the footer, and its menu lists the sections", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const bar = page.getByRole("banner");
  await expect(bar).toHaveCSS("position", "absolute");
  await expect(async () => {
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(bar).toHaveCSS("position", "fixed", { timeout: 1000 });
  }).toPass();
  await expect(bar.getByRole("button", { name: "What do you want to do?" })).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(bar).toHaveCSS("position", "absolute");
  await bar.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: /^PDF/ }).click();
  await expect(page).toHaveURL(/\/pdf-tools$/);
});

test("home on a phone: a tap opens a folder, and a second tap closes it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await expect(async () => {
    await page.getByRole("link", { name: /^PDF tools, / }).click();
    await expect(openFolder(page).getByRole("link", { name: "Merge PDF" })).toBeVisible({ timeout: 1500 });
  }).toPass();
  // One set of papers: those above the folders change to the open folder's.
  await expect(page.locator(".home-loose[data-out]")).toHaveCount(4);
  await expect(openFolder(page).locator(".home-loose")).toHaveCount(0);
  await expect(openFolder(page).getByRole("link", { name: /^All \d+ PDF tools$/ })).toHaveAttribute("href", "/pdf-tools");
  await page.getByRole("link", { name: /^PDF tools, / }).click();
  await expect(openFolder(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });
  test("home: the footer's links fit on one line and open at the first tap", async ({ page }) => {
    await page.goto("/");
    const links = page.getByRole("contentinfo").getByRole("link");
    const boxes = await links.evaluateAll((all) => all.map((a) => a.getBoundingClientRect()).map((r) => [Math.round(r.top), r.height]));
    expect(new Set(boxes.map(([top]) => top)).size).toBe(1);
    expect(boxes.every(([, high]) => high >= 44)).toBe(true);
    await links.filter({ hasText: "Privacy" }).tap();
    await expect(page).toHaveURL(/\/privacy$/);
  });
});

test("home: recent tools are the ones really opened, newest first, and can be cleared", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^PDF tools, / })).toBeAttached();
  const recent = page.getByRole("region", { name: "Your recent tools" });
  await expect(recent).toHaveCount(0);
  // The note is made once the page is running, so each visit waits for it.
  for (const slug of ["merge-pdf", "components", "icon-refactor", "merge-pdf"]) {
    await page.goto(`/${slug}`);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("purpletab:recent-tools") ?? "[]")[0])).toBe(slug);
  }
  await page.goto("/");
  await expect(recent.getByRole("link")).toHaveText(["Merge PDF", "Icon Refactor", "Components"]);
  await expect(recent.getByRole("link").first()).toHaveAttribute("href", "/merge-pdf");
  await recent.getByRole("button", { name: "Clear" }).click();
  await expect(recent).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("link", { name: /^PDF tools, / })).toBeAttached();
  await expect(recent).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("navbar: hovering a section previews it and blurs the page; clicking opens the section", async ({ page }) => {
  await page.goto("/bootstrap");
  const bar = page.getByRole("banner");
  await bar.getByRole("link", { name: "Image", exact: true }).hover();
  const preview = page.getByRole("region", { name: "Section preview" });
  await expect(preview.getByText("Image tools", { exact: true })).toBeVisible();
  await expect(preview.getByRole("link", { name: "Remove background" })).toBeVisible();
  await bar.getByRole("link", { name: "PDF", exact: true }).hover();
  await expect(preview.getByText("PDF tools", { exact: true })).toBeVisible();
  await expect(preview.getByRole("link", { name: "Merge PDF" })).toBeVisible();
  await bar.getByRole("button", { name: "More" }).hover();
  await expect(preview.getByText("Text & code", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await bar.getByRole("link", { name: "Design", exact: true }).click();
  await expect(page).toHaveURL(/\/design-tools$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design tools");
  // The folder pages have the homepage's bar. This one marks the section you are in.
  await page.goto("/bootstrap");
  await expect(bar.getByRole("link", { name: "Bootstrap+", exact: true })).toHaveAttribute("aria-current", "page");
});

test("Bootstrap+ has its sidebar with a filter", async ({ page }) => {
  await page.goto("/bootstrap");
  const side = page.locator("aside").filter({ has: page.getByLabel(/^Filter /) });
  const links = side.locator("details").getByRole("link");
  const all = await links.count();
  await side.getByLabel(/^Filter /).fill("theme");
  await expect(side.getByRole("link", { name: "Theme Builder" })).toBeVisible();
  expect(await links.count()).toBeLessThan(all);
  await side.getByLabel(/^Filter /).fill("");
  await expect(page.getByRole("heading", { name: "Three ways in" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Components/ }).first()).toBeVisible();
});

test("the menu covers the screen, opens the folder that is pointed at, and gives the focus back", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Open menu" });
  const place = await button.boundingBox();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(async () => {
    await button.click({ timeout: 1000 });
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
  const close = menu.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  expect(await close.boundingBox()).toEqual(place);
  await expect(menu.locator("[data-lit]")).toHaveCount(0);
  // The page behind stays where it is.
  await expect(page.locator("body")).toHaveAttribute("data-scroll-locked");
  await menu.getByRole("link", { name: /^PDF/ }).hover();
  await expect(menu.locator("[data-lit]")).toHaveText(/^PDF/);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.locator("body")).not.toHaveAttribute("data-scroll-locked");
});

test("the phone menu shows a folder for each section on one screen, with the other pages below", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/tools");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.locator(".menu-folder")).toHaveCount(12);
  for (const name of [/^Image/, /^Guides/, "All tools", "About", "Contact", "Privacy", "Terms"]) await expect(menu.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  expect(await menu.locator(".menu-scroll").evaluate((e) => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth])).toEqual([0, 0]);
  await menu.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(menu).toHaveCount(0);
});

test("phone menu lists the sections", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tools");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: /^Image/ }).click();
  await expect(page).toHaveURL(/\/image-tools$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("All tools: every tool has one card, a folder shows its own, and the search looks in all of them", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/tools");
  const main = page.getByRole("main");
  await expect(page.getByRole("heading", { level: 1, name: "All tools" })).toBeVisible();
  const cards = main.locator("li a");
  const links = await cards.evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
  expect(new Set(links).size).toBe(links.length);
  expect(links.length).toBe(Number((await main.getByRole("status").textContent())!.match(/^(\d+) free tools/)![1]));
  await expect(main.getByRole("link", { name: "See the AI tools" })).toHaveAttribute("href", "/ai-tools");

  // A folder from far down the list starts at its top.
  const folder = (name: string) => main.getByRole("group", { name: "Show" }).getByRole("button", { name, exact: true });
  await main.getByRole("heading", { name: "Media tools" }).scrollIntoViewIfNeeded();
  await folder("PDF").click();
  await expect(folder("PDF")).toHaveAttribute("aria-pressed", "true");
  await expect(folder("All")).toHaveAttribute("aria-pressed", "false");
  await expect(main.getByRole("heading", { level: 2 })).toHaveCount(1);
  await expect(main.getByRole("heading", { name: "PDF tools" })).toBeInViewport({ ratio: 1 });
  await expect(cards.filter({ hasText: "Merge PDF" })).toBeInViewport();
  await expect(cards.filter({ hasText: "HEIC to JPG" })).toHaveCount(0);
  await folder("AI tools").click();
  await expect(cards.filter({ hasText: "Remove background" })).toHaveCount(1);

  // The search looks in every folder, and the words can be in any order.
  const field = main.getByLabel("Search tools", { exact: true });
  await field.fill("heic");
  await expect(folder("All")).toHaveAttribute("aria-pressed", "true");
  await expect(cards.filter({ hasText: "HEIC to JPG" })).toBeVisible();
  await expect(main.getByRole("status")).toHaveText(/^\d+ tools? found\.$/);
  await field.fill("background remove");
  await expect(cards.filter({ hasText: "Remove background" })).toHaveCount(1);
  await field.fill("zzzz");
  await expect(main.getByRole("heading", { name: "No tool matches “zzzz”" })).toBeVisible();
  await expect(main.getByRole("status")).toHaveText("0 tools found.");
  await main.getByRole("button", { name: "Clear the search" }).click();
  await expect(field).toBeFocused();
  await expect(cards).toHaveCount(links.length);
  // The bar's own search is away while this one is on the screen. Its keys still work.
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox", { name: "Search tools, components and icons" })).toBeFocused();
  expect(errors).toEqual([]);
});

test("All tools: on a large screen, the folders stay in reach after picking one with few tools", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/tools");
  const folder = (name: string) => page.getByRole("group", { name: "Show" }).getByRole("button", { name, exact: true });
  await page.getByRole("main").getByRole("heading", { name: "Media tools" }).evaluate((e) => e.scrollIntoView());
  await folder("File").click();
  await page.waitForTimeout(500);
  await expect(page.locator(".home-bar")).toHaveAttribute("data-at", "page");
  await folder("AI tools").click({ timeout: 3000 });
  await expect(folder("AI tools")).toHaveAttribute("aria-pressed", "true");
});

test("All tools: a folder in the address is picked", async ({ page }) => {
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.goto("/tools#pdf");
    await expect(page.getByRole("button", { name: "PDF", exact: true, pressed: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(/^PDF tools/);
    await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("homepage: how it works, and a link to every guide", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  await expect(main.getByRole("heading", { name: "How it works" })).toBeVisible();
  const guides = main.locator('a[href^="/guides/"]');
  await expect(guides).toHaveCount(8);
  for (const width of [360, 820, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
  }
  await main.getByRole("link", { name: /^Get a PDF under an upload limit/ }).click();
  await expect(page).toHaveURL(/\/guides\/pdf-upload-limit$/);
});

test("page not found: at any address, with one bar and one footer, and ways back", async ({ page }) => {
  for (const path of ["/no-such-page", "/image-tools/no-such-page", "/components/no-such-page", "/guides/no-such-page"]) {
    const wrong: string[] = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    const res = await page.goto(path);
    expect(res!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    for (const part of ["header", "main", "footer", "h1"]) await expect(page.locator(part), `${path} ${part}`).toHaveCount(1);
    expect(wrong, path).toEqual([]);
  }
  await expect(page).toHaveTitle(/^Page not found/);
  await page.getByRole("main").getByRole("link", { name: "See all tools" }).click();
  await expect(page).toHaveURL(/\/tools$/);
  await expect(page.getByRole("heading", { level: 1, name: "All tools" })).toBeVisible();
});

test("Ctrl+K searches tools, components and icons", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox", { name: "Search tools, components and icons" });
  await expect(box).toBeFocused();
  await box.fill("heic");
  await expect(page.getByRole("option", { name: /HEIC to JPG/ })).toBeVisible();
  await box.fill("modal");
  await expect(page.getByRole("option", { name: /^Pop-up \(modal\)/ }).first()).toBeVisible();
  await box.fill("trash");
  await page.getByRole("option", { name: /Search icons for “trash”/ }).click();
  await expect(page).toHaveURL(/\/icons#search=trash$/);
  // The Icons page loads its icon data first, which can take a while when tests run side by side.
  await expect(page.getByLabel("Search icons")).toHaveValue("trash", { timeout: 15_000 });
  // Escape closes it.
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Search" })).toHaveCount(0);
});

test("security headers and AdSense tags are present", async ({ page }) => {
  const res = await page.goto("/");
  const h = res!.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  await expect(page.locator('meta[name="google-adsense-account"]')).toHaveAttribute("content", "ca-pub-8626316840788846");
  const ads = await page.request.get("/ads.txt");
  expect(await ads.text()).toContain("pub-8626316840788846");
});

test("legal pages: visitor counts and Google's cookies are explained, and only there", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: /Cloudflare Web Analytics/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "4. Cookies from Google" })).toBeVisible();
  for (const path of ["/privacy", "/terms", "/about"]) {
    await page.goto(path);
    await expect(page.getByText(/AdSense|advertis/i)).toHaveCount(0);
  }
  await page.goto("/terms");
  await expect(page.getByText(/use of LocalTab/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "4. Code you copy" })).toBeVisible();
});

test("no links to the source code or open-source claims", async ({ page }) => {
  for (const path of ["/", "/about", "/contact", "/terms"]) {
    await page.goto(path);
    await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(page.getByText(/MIT License|open-source set of tools|is open source under/)).toHaveCount(0);
  }
});

test("planned tools are not on the tools page and don't open", async ({ page }) => {
  await page.goto("/tools");
  await expect(page.getByRole("main").getByText("Soon", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("main").getByText("Automatic captions")).toHaveCount(0);
  const res = await page.request.get("/automatic-captions");
  expect(res.status()).toBe(404);
});

test("reduced motion turns animations off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const ms = await page.locator(".motion-page").evaluate((el) => parseFloat(getComputedStyle(el).animationDuration) * 1000);
  expect(ms).toBeLessThan(1);
});

test("the section sidebar's groups fold and unfold, even when clicked quickly", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/bootstrap");
  const groups = page.locator("details.group\\/nav");
  const first = groups.first();
  // Clicks spread over several moments, before React redraws: this used to crash the page (reading 'open' of null).
  await page.evaluate(async () => {
    const s = [...document.querySelectorAll("details.group\\/nav > summary")] as HTMLElement[];
    for (let k = 0; k < 12; k++) {
      s[k % Math.min(4, s.length)].click();
      await new Promise((r) => setTimeout(r, k % 3));
    }
  });
  await expect(page.getByText("Application error")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // A normal click still folds and unfolds a group.
  const wasOpen = await first.evaluate((d) => (d as HTMLDetailsElement).open);
  await first.locator("summary").click();
  await expect.poll(() => first.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(!wasOpen);
  await first.locator("summary").click();
  await expect.poll(() => first.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(wasOpen);
  expect(errors).toEqual([]);
});
