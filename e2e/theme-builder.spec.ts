import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { watchErrors } from "./helpers";
import { UI_RELEASE } from "../src/lib/ui-theme/versions";

const TEMPLATE = join(__dirname, "..", "src", "lib", "theme-studio", "kit", "fixtures", "template.css");
const INTER = join(__dirname, "..", "public", "vendor", "fonts", "inter.woff2");

const preview = (page: Page) => page.frameLocator('iframe[title="Theme preview"]');
const step = (page: Page, name: string) => page.getByRole("navigation", { name: "Steps" }).getByRole("button", { name: new RegExp(`${name}$`) }).click();
/** The button that opens a colour's codes. */
const more = (page: Page, id: string) => page.locator(`[id="colour-${id}"]`);
/** The files of your own font are asked for below the fonts. */
const ownFont = (page: Page) => page.getByRole("button", { name: /^Your own font/ }).click();
const download = (page: Page) => page.getByRole("button", { name: /^Download ui\.css\s*·/ });
/** Start, "Update my ui.css": drop a file, then carry on to change the theme. */
const updateWith = async (page: Page, file: { name: string; mimeType: string; buffer: Buffer }, adjust = true) => {
  await page.getByRole("button", { name: /^Update my ui\.css/ }).click();
  await page.getByLabel("Open a ui.css or purpletab-theme.json").setInputFiles(file);
  if (adjust) await page.getByRole("button", { name: /^Adjust my theme/ }).click();
};

test("Theme Studio's address moves to Theme Builder for good", async ({ request }) => {
  const res = await request.get("/theme-studio", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toBe("/theme-builder");
});

test("the preview follows the primary colour, and md: sizes switch at tablet width", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/theme-builder");
  await step(page, "Colour");
  await page.getByLabel("Primary colour code").fill("#0f766e");
  const save = preview(page).getByRole("button", { name: "Save order" });
  await expect.poll(() => save.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(15, 118, 110)");

  await step(page, "Shape");
  const newOrder = preview(page).getByRole("button", { name: "New order" });
  await page.getByRole("group", { name: "Screen width" }).getByRole("button", { name: "Phone" }).click();
  await expect.poll(() => newOrder.evaluate((el) => el.getBoundingClientRect().height)).toBe(32);
  await page.getByRole("group", { name: "Screen width" }).getByRole("button", { name: "Tablet" }).click();
  await expect.poll(() => newOrder.evaluate((el) => el.getBoundingClientRect().height)).toBe(46);
  expect(errors).toEqual([]);
});

test("Buttons shows every state at once, including the focus ring", async ({ page }) => {
  await page.goto("/theme-builder");
  await step(page, "Buttons");
  await page.getByRole("group", { name: "Ring width" }).getByRole("button", { name: "4px" }).click();
  const focused = page.frameLocator('iframe[title="All states"]').locator("button.is-focus").first();
  await expect.poll(() => focused.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("0px 0px 0px 6px");
});

test("the downloaded ui.css has the settings and custom screen sizes", async ({ page }) => {
  await page.goto("/theme-builder");
  await page.getByLabel("Theme name").fill("Teal shop");
  await step(page, "Colour");
  await page.getByLabel("Primary colour code").fill("#0f766e");
  await step(page, "Shape");
  await page.getByRole("group", { name: "Screen sizes" }).getByRole("button", { name: /^Custom/ }).click();
  await page.getByLabel("md width in pixels").fill("700");
  await step(page, "Export");
  const [file] = await Promise.all([page.waitForEvent("download"), download(page).click()]);
  expect(file.suggestedFilename()).toBe("ui.css");
  const css = readFileSync((await file.path())!, "utf8");
  expect(css).toContain('"name":"Teal shop"');
  expect(css).toContain('"primary":"#0f766e"');
  expect(css).toContain("--ui-primary: #0f766e;");
  expect(css).toContain("@media (min-width: 700px)");
});

test("Bootstrap only: no Tailwind start or format, and an old Tailwind ui.css comes back as a Bootstrap one with the same widths", async ({ page, request }) => {
  const errors = watchErrors(page);
  await page.goto("/theme-builder");
  await expect(page.getByRole("button", { name: /^Tailwind CSS/ })).toHaveCount(0);
  const old = (await (await request.get("/ui.css")).text())
    .replace(/^\/\*! ui\.css · Default · version [\d.]+ ·/, "/*! ui.css (Tailwind v4) · Wind shop · version 6 ·")
    .replace('"name":"Default"', '"name":"Wind shop"')
    .replace('"breakpointPreset":"bootstrap"', '"breakpointPreset":"tailwind"')
    .replace(/"breakpoints":\{[^}]*\}/, '"breakpoints":{"sm":640,"md":768,"lg":1024,"xl":1280,"xxl":1536}');
  expect(old).toMatch(/^\/\*! ui\.css \(Tailwind v4\) · Wind shop · version 6 ·/);
  expect(old).toContain('"breakpointPreset":"tailwind"');
  await updateWith(page, { name: "ui.css", mimeType: "text/css", buffer: Buffer.from(old) }, false);
  await expect(page.getByText(/ui\.css is up to date/)).toBeVisible();
  await page.getByRole("button", { name: /^Adjust my theme/ }).click();
  await expect(page.getByLabel("Theme name")).toHaveValue("Wind shop");
  await step(page, "Export");
  await expect(page.getByRole("group", { name: "Your project uses" })).toHaveCount(0);
  await expect(page.getByText("Other frameworks")).toHaveCount(0);
  await expect(page.getByText("Put these two lines in the head of your layout, after Bootstrap.")).toBeVisible();
  const [d] = await Promise.all([page.waitForEvent("download"), download(page).click()]);
  const css = readFileSync((await d.path())!, "utf8");
  expect(css).toMatch(/^\/\*! ui\.css · Wind shop · version \d+\.\d+\.\d+ ·/);
  expect(css).not.toContain("@theme");
  expect(css).toContain(".ui-btn {");
  // Tailwind's widths are kept, as custom ones.
  expect(css).toContain('"breakpointPreset":"custom"');
  expect(css).toContain("@media (min-width: 1024px)");
  expect(errors).toEqual([]);
});

test("Start: a template, a theme to pick, an older ui.css to update, and a Theme Studio file", async ({ page }) => {
  await page.goto("/theme-builder");
  // 1. A Bootstrap template: its colour, font and corners carry over.
  await page.getByLabel("Choose a CSS file").setInputFiles(TEMPLATE);
  await expect(page.getByText("Read template.css")).toBeVisible();
  await expect(page.getByText("Primary #2a7de1")).toBeVisible();

  // 2. A ready-made theme, and Surprise me.
  await page.getByRole("button", { name: /^Pick a theme/ }).click();
  await page.getByRole("group", { name: "Starter themes" }).getByRole("button", { name: /^Ocean/ }).click();
  await expect(page.getByRole("group", { name: "Starter themes" }).getByRole("button", { name: /^Ocean/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Surprise me" }).click();
  await expect(page.getByRole("button", { name: /^Next: Colour/ })).toBeVisible();

  // 3. A ui.css made before: what version it is, what a download adds, and the update itself.
  const css = (await (await page.request.get("/ui.css")).text()).replace('"name":"Default"', '"name":"Opened shop"').replace('"primary":"#4f46e5"', '"primary":"#be185d"');
  const older = css.replace(/--ui-version:\s*\d+;/, "--ui-version: 4;").replace(/· version \d+\.\d+\.\d+ ·/, "· version 2.3.0 ·");
  await page.getByRole("button", { name: /^Update my ui\.css/ }).click();
  await page.getByLabel("Open a ui.css or purpletab-theme.json").setInputFiles({ name: "my-ui.css", mimeType: "text/css", buffer: Buffer.from(older) });
  await expect(page.getByText(`my-ui.css is ui.css 2.3.0. Version ${UI_RELEASE} is out.`)).toBeVisible();
  await expect(page.getByText("You're done if you only wanted to update.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Next:/ })).toHaveCount(0);
  const [updated] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download updated ui.css" }).click()]);
  const text = readFileSync((await updated.path())!, "utf8");
  expect(text).toContain(`/*! ui.css · Opened shop · version ${UI_RELEASE} ·`);
  expect(text).toContain('"primary":"#be185d"');
  await page.getByRole("button", { name: /^Adjust my theme/ }).click();
  await expect(page.getByLabel("Theme name")).toHaveValue("Opened shop");

  // 4. A theme from Theme Studio has nothing to update; it opens on its colours.
  await step(page, "Start");
  const json = JSON.stringify({ name: "Rose shop", brand: "#e11d48", neutral: "slate", radius: 0.75, font: "inter" });
  await updateWith(page, { name: "purpletab-theme.json", mimeType: "application/json", buffer: Buffer.from(json) });
  await expect(page.getByLabel("Primary colour code")).toHaveValue("#e11d48");
});

test("a theme made here shows in the component library", async ({ page }) => {
  await page.goto("/theme-builder");
  await page.getByLabel("Theme name").fill("Library test");
  await step(page, "Colour");
  await page.getByLabel("Primary colour code").fill("#b45309");
  await page.waitForTimeout(500); // saved a moment after the last change
  await step(page, "Export");
  await page.getByRole("link", { name: /Open the components/ }).click();
  await page.goto("/components/button");
  await expect(page.getByLabel("Theme for the examples")).toHaveText("Library test");
  const article = page.getByRole("article", { name: "Button: Colours", exact: true });
  await article.scrollIntoViewIfNeeded();
  await expect.poll(() => article.frameLocator("iframe").locator(".ui-btn").first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(180, 83, 9)");
});

test("a colour opens below its row, one at a time, with the mouse and the keyboard", async ({ page }) => {
  // A laptop: tall screens show every row at once, and the page has nowhere to scroll back to.
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/theme-builder");
  await step(page, "Colour");
  const primary = more(page, "primary");
  await expect(primary).toHaveAttribute("aria-expanded", "false");
  await primary.click();
  await expect(primary).toHaveAttribute("aria-expanded", "true");
  const details = page.getByRole("region", { name: "Primary" });
  await expect(details).toBeVisible();
  // The details come after the button, so Tab goes into them.
  await expect(primary).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(details.locator(":focus")).toHaveCount(1);
  // Another one opens. What was clicked stays where it was, though the long details above it are gone.
  const info = more(page, "info");
  await info.scrollIntoViewIfNeeded();
  // Measured at the click itself: Playwright may scroll the row into view first.
  await info.evaluate((el) => addEventListener("click", () => (el.dataset.at = String(el.getBoundingClientRect().top)), { capture: true, once: true }));
  await info.click();
  await expect(primary).toHaveAttribute("aria-expanded", "false");
  await expect(info).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("region", { name: "Info" })).toBeVisible();
  await expect(details).toHaveCount(0);
  // The row grows while it opens, so the button in its middle moves by half of that.
  expect(await info.evaluate((el) => Math.abs(el.getBoundingClientRect().top - Number(el.dataset.at)))).toBeLessThan(24);
  await info.click();
  await expect(info).toHaveAttribute("aria-expanded", "false");
});

/** A look inside the example of a setting: it is drawn in the page itself, in a shadow root. */
const example = (page: Page, setting: string) => page.locator(`[data-setting="${setting}"] .tb-example`).first();

test("every setting shows what it does right beside it", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/theme-builder");
  await step(page, "Shape");
  const look = (setting: string, part: string, prop: string) =>
    example(page, setting)
      .locator(part)
      .first()
      .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
  await expect.poll(() => look("borders", ".ui-card", "border-top-width")).toBe("1px");
  await page.getByRole("group", { name: "Borders" }).getByRole("button", { name: "Heavy" }).click();
  await expect.poll(() => look("borders", ".ui-card", "border-top-width")).toBe("3px");
  await expect(example(page, "borders")).toBeInViewport();
  const slider = page.getByRole("slider", { name: "Corner size in pixels" });
  await slider.focus();
  await page.keyboard.press("Home");
  await expect.poll(() => look("corners", ".ui-btn", "border-top-left-radius")).toBe("0px");
  // The site's own look stays out of the examples, and theirs out of the site.
  await expect(page.getByRole("button", { name: "Back to Modern" })).toBeVisible();
  await page.getByRole("button", { name: "Back to Modern" }).click();
  await expect.poll(() => look("borders", ".ui-card", "border-top-width")).toBe("1px");

  // Light or dark is one choice for every example.
  const light = await look("borders", ".ui-card", "background-color");
  await page.getByRole("group", { name: "Light or dark settings" }).getByRole("button", { name: "Dark" }).click();
  await expect.poll(() => look("borders", ".ui-card", "background-color")).not.toBe(light);
  await step(page, "Text");
  await page.getByRole("group", { name: "Base size" }).getByRole("button", { name: "14px" }).click();
  await expect.poll(() => look("size", "p:nth-child(3)", "font-size")).toBe("14px");
  expect(errors).toEqual([]);
});

test("the page below the settings points at what one changes, and Export goes without it", async ({ page }) => {
  await page.goto("/theme-builder");
  const pane = page.getByRole("region", { name: "Preview", exact: true });
  await step(page, "Colour");
  await more(page, "warning").click();
  const outline = (selector: string) => preview(page).locator(selector).first().evaluate((el) => getComputedStyle(el).outlineStyle);
  await expect.poll(() => outline(".ui-badge-warning")).toBe("dashed");
  expect(await outline(".ui-badge-info")).toBe("none");
  await step(page, "Motion");
  await page.getByRole("group", { name: "Motion" }).getByRole("button", { name: /^Lively/ }).click();
  await expect(page.getByRole("navigation", { name: "Steps" })).toContainText("Lively");
  // Dark mode off in the theme: nothing dark to look at.
  await step(page, "Colour");
  await page.getByRole("group", { name: "Dark mode" }).getByRole("button", { name: /^Off/ }).click();
  await expect(pane.getByRole("button", { name: "Dark" })).toBeDisabled();
  await expect(page.getByText("No dark mode", { exact: true })).toBeVisible();
  await step(page, "Export");
  await expect(pane).toHaveCount(0);
});

test("each step shows what you have chosen in it, and the page has its help", async ({ page }) => {
  await page.goto("/theme-builder");
  await page.getByRole("button", { name: /^Pick a theme/ }).click();
  await page.getByRole("group", { name: "Starter themes" }).getByRole("button", { name: /^Ocean/ }).click();
  const steps = page.getByRole("navigation", { name: "Steps" });
  await expect(steps).toContainText(/\d+px corners/);
  await page.getByRole("button", { name: "Next: Colour" }).click();
  await expect(steps.getByRole("button", { name: "Colour" })).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(steps.getByRole("button", { name: "Start" })).toHaveAttribute("aria-current", "step");
  const parts = page.getByRole("navigation", { name: "On this page" });
  await expect(parts.getByRole("link")).toHaveText(["How to use it", "About Theme Builder", "Good to know", "What lands in your project", "Making the file smaller", "After you replace the file", "Questions", "Use your theme"]);
  await expect(page.locator("#main").getByRole("link", { name: /^Add ui\.css to your project/ })).toHaveAttribute("href", "/components/install");
});

test("on a phone: one column, no sideways scroll, and the button you change stays in view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder");
  await expect(page.getByRole("region", { name: "Start" })).toBeVisible();
  for (const name of ["Start", "Colour", "Buttons", "Text", "Shape", "Motion", "Export"]) {
    await step(page, name);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(390);
  }
  await step(page, "Colour");
  await more(page, "primary").click();
  await expect(page.getByRole("region", { name: "Primary" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await step(page, "Buttons");
  const strip = page.getByRole("group", { name: "Hover background", exact: true });
  await strip.getByRole("button", { name: "900", exact: true }).click();
  await expect(strip).toBeInViewport({ ratio: 0.9 });
  const now = page.locator(".tb-now");
  await expect(now).toBeInViewport({ ratio: 0.9 });
  await expect.poll(() => now.locator(".ui-btn").first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(42, 36, 134)");
});

test("your own font: upload, preview, kept after a reload, and the ZIP with the files", async ({ page }) => {
  const errors = watchErrors(page);
  const woff2 = readFileSync(INTER);
  await page.goto("/theme-builder");
  await step(page, "Text");
  await ownFont(page);
  await page.getByLabel("Upload your font files").setInputFiles([
    { name: "Satoshi-Bold.woff2", mimeType: "font/woff2", buffer: woff2 },
    { name: "Satoshi-Regular.woff2", mimeType: "font/woff2", buffer: woff2 },
    { name: "notes.woff2", mimeType: "font/woff2", buffer: Buffer.from("not a font at all") },
  ]);
  await expect(page.getByLabel("Font name")).toHaveValue("Satoshi");
  await expect(page.getByText("Not added: notes.woff2: not a woff2 font file.")).toBeVisible();
  await expect(page.getByLabel("Weight of Satoshi-Bold.woff2")).toHaveAttribute("data-value", "700");
  await expect(page.getByRole("group", { name: "Body font" }).getByRole("button", { pressed: true })).toContainText("Satoshi");

  // The preview uses it, under its own ui- name.
  const frameFont = () =>
    preview(page)
      .locator(".ui-btn")
      .first()
      .evaluate((el) => ({ family: getComputedStyle(el).fontFamily, loaded: el.ownerDocument.fonts.check('600 16px "ui-Satoshi"') }));
  await expect.poll(frameFont).toEqual({ family: "ui-Satoshi, ui-sans-serif, system-ui, sans-serif", loaded: true });

  // Kept in this browser: still there after a reload.
  await page.waitForTimeout(500);
  await page.reload();
  await step(page, "Text");
  await expect(page.getByLabel("Font name")).toHaveValue("Satoshi");
  await expect.poll(frameFont).toEqual({ family: "ui-Satoshi, ui-sans-serif, system-ui, sans-serif", loaded: true });

  await step(page, "Export");
  await expect(page.getByText("public/css/fonts/Satoshi-Bold.woff2")).toBeVisible();
  const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download your files (ZIP)" }).click()]);
  const JSZip = (await import("jszip")).default;
  const z = await JSZip.loadAsync(readFileSync((await zip.path())!));
  expect(Object.values(z.files).filter((f) => !f.dir).map((f) => f.name).sort()).toEqual(["css/fonts/Satoshi-Bold.woff2", "css/fonts/Satoshi-Regular.woff2", "css/ui.css", "js/ui.js"]);
  const css = await z.file("css/ui.css")!.async("string");
  expect(css).toContain('font-family: "ui-Satoshi";');
  expect(css).toContain('src: url("fonts/Satoshi-Bold.woff2") format("woff2");');
  expect((await z.file("css/fonts/Satoshi-Bold.woff2")!.async("uint8array")).byteLength).toBe(woff2.byteLength);

  // Removing it goes back to the page's font.
  await step(page, "Text");
  await page.getByRole("button", { name: "Remove the uploaded font" }).click();
  await expect(page.getByRole("group", { name: "Body font" }).getByRole("button", { pressed: true })).toContainText("Your page's font");
  expect(errors).toEqual([]);
});

test("a ui.css with an uploaded font, opened where its files aren't, says so", async ({ page }) => {
  const css = (await (await page.request.get("/ui.css")).text()).replace('"font":"inherit","customFont":null', '"font":"custom","customFont":{"family":"Satoshi","faces":[{"file":"Satoshi-Regular.woff2","weight":400,"style":"normal","variable":false}]}');
  expect(css).toContain('"font":"custom"');
  await page.goto("/theme-builder");
  await updateWith(page, { name: "ui.css", mimeType: "text/css", buffer: Buffer.from(css) });
  await step(page, "Text");
  await expect(page.getByText(/This theme uses Satoshi, but its files aren.t in this browser/)).toBeVisible();
  await page.getByLabel("Upload your font files").setInputFiles({ name: "Satoshi-Regular.woff2", mimeType: "font/woff2", buffer: readFileSync(INTER) });
  await expect(page.getByLabel("Font name")).toHaveValue("Satoshi");
});

test("the component library shows a theme's uploaded font", async ({ page }) => {
  await page.goto("/theme-builder");
  await page.getByLabel("Theme name").fill("Font test");
  await step(page, "Text");
  await ownFont(page);
  await page.getByLabel("Upload your font files").setInputFiles({ name: "Satoshi-Regular.woff2", mimeType: "font/woff2", buffer: readFileSync(INTER) });
  await expect(page.getByLabel("Font name")).toHaveValue("Satoshi");
  await page.waitForTimeout(500); // saved a moment after the last change
  await step(page, "Export");
  await page.getByRole("link", { name: /Open the components/ }).click();
  await page.goto("/components/button");
  const article = page.getByRole("article", { name: "Button: Colours", exact: true });
  await article.scrollIntoViewIfNeeded();
  await expect
    .poll(() => article.frameLocator("iframe").locator(".ui-btn").first().evaluate((el) => el.ownerDocument.fonts.check('600 16px "ui-Satoshi"') && getComputedStyle(el).fontFamily.startsWith("ui-Satoshi")), { timeout: 20_000 })
    .toBe(true);
});

test("on a phone held sideways everything fits the width", async ({ page }) => {
  for (const [width, height] of [[667, 375], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/theme-builder");
    for (const name of ["Colour", "Buttons", "Shape", "Export"]) {
      await step(page, name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} ${width}x${height}`).toBeLessThanOrEqual(0);
    }
  }
});

test("Colour: every shade with its code, which one is yours, and the classes to copy", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = watchErrors(page);
  await page.goto("/theme-builder");
  await step(page, "Colour");
  const all = page.getByRole("group", { name: / shades$/ });
  await expect(all).toHaveCount(6);
  // A shade opens its colour, in the settings too.
  await all.filter({ has: page.getByRole("button", { name: /^success-700/ }) }).getByRole("button", { name: /^success-700/ }).click();
  await expect(more(page, "success")).toHaveAttribute("aria-expanded", "true");
  const green = page.getByRole("group", { name: "Success shades" });
  await expect(green.getByRole("button", { name: "success-500, #16a34a, your colour" })).toBeVisible();
  await expect(page.getByText(/are easy to read\.|so they are easy to read/)).toBeVisible();
  await green.getByRole("button", { name: /your colour$/ }).click();
  await expect(page.getByText("ui-btn-success is exactly this one.")).toBeVisible();
  await page.getByRole("button", { name: "Copy ui-btn-success", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("ui-btn-success");
  // Another colour changes them all at once.
  await page.getByLabel("Success colour code").fill("#0f766e");
  await expect(green.getByRole("button", { name: /#0f766e, your colour$/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Buttons: a colour's own hover and selected look, back to automatic, and Bootstrap's own buttons", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/theme-builder");
  await step(page, "Buttons");
  await page.getByRole("group", { name: "Button colours" }).getByRole("button", { name: "Success" }).click();
  const states = page.frameLocator('iframe[title="All states"]');
  const look = (selector: string, prop: "backgroundColor" | "color") => states.locator(selector).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
  await expect.poll(() => look("button.ui-btn-success", "backgroundColor")).toBe("rgb(22, 163, 74)");
  const hover800 = page.getByRole("group", { name: "Hover background", exact: true }).getByRole("button", { name: "800", exact: true });
  await hover800.click();
  await expect.poll(() => look("button.is-hover:not(.is-active)", "backgroundColor")).toBe("rgb(0, 87, 34)");
  expect(await look("button.is-hover:not(.is-active)", "color")).toBe("rgb(255, 255, 255)");
  await expect(hover800).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("group", { name: "State", exact: true }).getByRole("button", { name: "Selected" }).click();
  await page.getByLabel("Selected background of your own code").fill("#111827");
  await expect.poll(() => look('button[aria-pressed="true"]', "backgroundColor")).toBe("rgb(17, 24, 39)");
  await expect(page.getByRole("navigation", { name: "Steps" })).toContainText("1 set by you");
  await page.getByRole("switch", { name: /Bootstrap's own buttons/ }).click();

  await step(page, "Export");
  const [file] = await Promise.all([page.waitForEvent("download"), download(page).click()]);
  const css = readFileSync((await file.path())!, "utf8");
  expect(css).toContain('"buttons":{"success":{"hover":"800","selected":"#111827"}}');
  expect(css).toMatch(/\.btn-success \{/);

  // It all comes back from the file, and goes back to automatic.
  await step(page, "Start");
  await updateWith(page, { name: "ui.css", mimeType: "text/css", buffer: Buffer.from(css) });
  await step(page, "Buttons");
  await page.getByRole("group", { name: "Button colours" }).getByRole("button", { name: "Success" }).click();
  await expect(hover800).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Make them automatic" }).click();
  await expect(hover800).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("navigation", { name: "Steps" })).toContainText("Automatic");
  expect(errors).toEqual([]);
});

test("a colour opened from a shade stays in view", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/theme-builder");
  await step(page, "Colour");
  await page.getByRole("group", { name: "Danger shades" }).getByRole("button", { name: /^danger-300/ }).click();
  await expect(page.getByLabel("Danger colour code")).toBeInViewport();
  await expect(page.getByRole("group", { name: "Danger shades" })).toBeInViewport();
  await expect(page.getByText("ui-btn-danger-300", { exact: true })).toBeVisible();
});

test("Export: everything in one ZIP, each file in its place", async ({ page }) => {
  await page.goto("/theme-builder");
  await step(page, "Export");
  const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download your files (ZIP)" }).click()]);
  expect(zip.suggestedFilename()).toBe("ui-files.zip");
  const JSZip = (await import("jszip")).default;
  const z = await JSZip.loadAsync(readFileSync((await zip.path())!));
  expect(Object.values(z.files).filter((f) => !f.dir).map((f) => f.name).sort()).toEqual(["css/ui.css", "js/ui.js"]);
  expect(await z.file("js/ui.js")!.async("string")).toMatch(/^\/\*! ui\.js/);

  // "Everything" puts back what was left out, and "Let me pick" remembers it.
  const way = (name: string) => page.getByRole("group", { name: "What goes in the file" }).getByRole("button", { name: new RegExp(`^${name}`) });
  await way("Let me pick").click();
  await page.getByRole("checkbox", { name: /^Charts/ }).uncheck();
  await expect(page.getByRole("status").filter({ hasText: "of 67 components" })).toBeVisible();
  await way("Everything").click();
  await expect(page.getByRole("status").filter({ hasText: "with all 67 components" })).toBeVisible();
  // Also when you look at the page check on the way.
  await way("Only what my page uses").click();
  await way("Let me pick").click();
  await expect(page.getByRole("checkbox", { name: /^Charts/ })).not.toBeChecked();
});

test("Buttons: on a laptop, a changed state shows without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/theme-builder");
  await step(page, "Buttons");
  await expect(page.locator(".tb-now")).toBeInViewport({ ratio: 0.9 });
  await page.getByRole("group", { name: "Hover background", exact: true }).getByRole("button", { name: "900", exact: true }).click();
  await expect(page.locator(".tb-now")).toBeInViewport({ ratio: 0.9 });
  await expect.poll(() => page.locator(".tb-now .ui-btn").first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(42, 36, 134)");
});
