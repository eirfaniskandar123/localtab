import { expect, test, type Page } from "@playwright/test";
import { pick, watchErrors } from "./helpers";

/** The background colour of the first element matching `selector` in an example's preview. */
/** Preview frames load lazily and can be slow when many tests run at once. */
const slow = expect.configure({ timeout: 20_000 });

const previewBg = async (page: Page, article: string, selector: string) => {
  // Previews only load near the screen.
  const box = page.getByRole("article", { name: article, exact: true });
  await box.scrollIntoViewIfNeeded();
  return box
    .frameLocator("iframe")
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor, null, { timeout: 5000 });
};

test("the component library: index, search, and a component's page", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = watchErrors(page);
  await page.goto("/components");
  await expect(page.getByRole("heading", { name: "Components", level: 1 })).toBeVisible();
  // The overview: Theme Builder, then a card with a drawing for every component.
  await expect(page.getByRole("main").getByRole("link", { name: /^Theme Builder/ })).toHaveAttribute("href", "/theme-builder");
  await expect(page.locator('a[href^="/components/"] .pt-draw svg')).toHaveCount(67);
  await expect(page.getByRole("main").getByRole("link", { name: /^Data table/ })).toContainText("Search, filters, sorting and bulk actions.");
  // Ctrl+K search finds components and their examples.
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search tools, components and icons" }).fill("tab");
  await page.getByRole("dialog", { name: "Search" }).getByRole("option", { name: /^Tabs/ }).first().click();
  await slow(page).toHaveURL(/\/components\/tabs$/);
  await expect(page.getByRole("heading", { name: "Tabs", level: 1 })).toBeVisible();

  // A page that still has the old look.
  await page.goto("/components/page-header");
  await expect(page.getByRole("heading", { name: "Page header", level: 1 })).toBeVisible();
  const example = page.getByRole("article", { name: "Page header: With a button" });
  await expect(example.frameLocator("iframe").locator(".ui-page-title")).toBeVisible();
  // Preview first; the code is one click away, HTML first, Blade one more.
  await example.getByRole("button", { name: "Code", exact: true }).click();
  const codeToShow = example.getByRole("group", { name: "Code to show" });
  await expect(codeToShow.getByRole("button")).toHaveText(["HTML", "Blade"]);
  await expect(example.locator("pre code")).toContainText('class="ui-page-header"');
  await codeToShow.getByRole("button", { name: "Blade" }).click();
  await expect(example.locator("pre code")).toContainText("<x-ui.page-header");
  await example.getByRole("button", { name: /^Copy Blade/ }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("<x-ui.page-header");
  // The choice is remembered on every page.
  await page.goto("/components/divider");
  const basic = page.getByRole("article", { name: "Divider: Plain and with text" });
  await basic.getByRole("button", { name: "Code", exact: true }).click();
  await expect(basic.locator("pre code")).toContainText('<x-ui.divider');
  await basic.getByRole("group", { name: "Code to show" }).getByRole("button", { name: "HTML" }).click();
  await expect(basic.locator("pre code")).toContainText('class="ui-divider"');
  // Back to the preview: it's still there, the same height (it stays in the page while the code shows).
  const frame = basic.locator("iframe");
  await basic.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(frame).toBeVisible();
  await expect.poll(() => frame.evaluate((f: HTMLIFrameElement) => f.contentDocument?.querySelectorAll(".ui-divider").length ?? 0)).toBeGreaterThan(0);
  // Tablet and phone widths, and Reload.
  await basic.getByRole("button", { name: "Phone", exact: true }).click();
  await expect(basic.locator("[data-screen-switch]")).toContainText("375 px wide");
  await expect.poll(() => frame.evaluate((f: HTMLIFrameElement) => f.contentWindow?.innerWidth)).toBe(375);
  await basic.getByRole("button", { name: /^Reload the preview/ }).click();
  await expect.poll(() => frame.evaluate((f: HTMLIFrameElement) => f.contentDocument?.querySelectorAll(".ui-divider").length ?? 0)).toBeGreaterThan(0);
  await basic.getByRole("button", { name: "Desktop", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Options" })).toBeVisible();
  await expect(page.getByText("resources/views/components/ui/divider.blade.php").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Before you start" })).toBeVisible();
  await expect(page.getByRole("link", { name: "ui.css (default look)" })).toHaveAttribute("href", "/ui.css");
  // The default look, until you open your own ui.css. No saved themes are offered here.
  await expect(page.getByRole("button", { name: "Use my ui.css…" })).toBeVisible();
  await expect(page.getByLabel("Theme for the examples")).toHaveCount(0);
  await page.goto("/components/page-header");
  await expect(page.getByRole("link", { name: /Next/ })).toHaveAttribute("href", "/components/auth-layout");
  expect(errors).toEqual([]);
});

test("every old component page still exists", async ({ request }) => {
  for (const id of ["modal", "confirm-delete", "pagination", "layout", "auth-layout", "tooltip", "steps"]) expect((await request.get(`/components/${id}`)).status(), id).toBe(200);
});

test("examples follow dark mode", async ({ page }) => {
  await page.goto("/components/button");
  const article = "Button: Colours";
  await slow.poll(() => previewBg(page, article, ".ui-btn")).toBe("rgb(79, 70, 229)");
  await page.getByRole("group", { name: "Light or dark examples" }).getByRole("button", { name: "Dark" }).click();
  await expect.poll(() => page.getByRole("article", { name: article, exact: true }).frameLocator("iframe").locator("html").getAttribute("data-bs-theme", { timeout: 2000 })).toBe("dark");
});

test("Use my ui.css shows the examples in that file's theme, in this tab only", async ({ page, context, request }) => {
  const css = await (await request.get("/ui.css")).text();
  const mine = css.replace('"name":"Default"', '"name":"Teal shop"').replace('"primary":"#4f46e5"', '"primary":"#0f766e"');
  await page.goto("/components/divider");
  // A file without settings is turned down with a message.
  await page.getByLabel("Open a ui.css file").setInputFiles({ name: "other.css", mimeType: "text/css", buffer: Buffer.from("body { color: red }") });
  await expect(page.getByText("That file has no Theme Builder settings.")).toBeVisible();
  await page.getByLabel("Open a ui.css file").setInputFiles({ name: "ui.css", mimeType: "text/css", buffer: Buffer.from(mine) });
  await expect(page.getByLabel("Theme for the examples")).toHaveText("Teal shop");
  // It stays while you move between pages in this tab…
  await page.goto("/components/button");
  await slow.poll(() => previewBg(page, "Button: Colours", ".ui-btn")).toBe("rgb(15, 118, 110)");
  // …the default look is one pick away…
  await pick(page, "Theme for the examples", "Default look");
  await slow.poll(() => previewBg(page, "Button: Colours", ".ui-btn")).toBe("rgb(79, 70, 229)");
  await pick(page, "Theme for the examples", "Teal shop");
  await slow.poll(() => previewBg(page, "Button: Colours", ".ui-btn")).toBe("rgb(15, 118, 110)");
  // …and it isn't saved as a theme: Theme Builder doesn't list it, and a new tab starts on the default look.
  expect(await page.evaluate(() => localStorage.getItem("purpletab:ui-themes"))).toBeNull();
  const other = await context.newPage();
  await other.goto("/components/button");
  await expect(other.getByRole("button", { name: "Use my ui.css…" })).toBeVisible();
  await other.close();
  // Stop using it: back to the default look.
  await pick(page, "Theme for the examples", "Stop using Teal shop");
  await expect(page.getByRole("button", { name: "Use my ui.css…" })).toBeVisible();
  await slow.poll(() => previewBg(page, "Button: Colours", ".ui-btn")).toBe("rgb(79, 70, 229)");
});

test("Button: every choice changes the button, its sizes and its code", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/components/button");
  const btn = page.frameLocator('iframe[title="Playground preview"]').locator(".ui-btn");
  const code = page.locator("#playground pre code");
  const choose = (group: string, name: string) => page.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true }).click();
  await expect(page.locator("#playground")).toContainText("Height 38 px");
  await expect(page.locator("#playground")).toContainText("Padding 16 px");
  await expect(page.locator("#playground")).not.toContainText("Gap");
  await expect(code).toHaveText('<button type="button" class="ui-btn">Save order</button>');
  await choose("Style", "Soft");
  await choose("Colour", "danger");
  await choose("Shade", "700");
  await choose("Size", "Large");
  await choose("Icon", "Before");
  await choose("Code to show", "Blade");
  await expect(code).toHaveText('<x-ui.button variant="soft" color="danger-700" size="lg" icon="check">Save order</x-ui.button>');
  await expect(btn).toHaveClass("ui-btn ui-btn-soft ui-btn-danger-700 ui-btn-lg");
  await expect(btn.locator("svg")).toHaveCount(1);
  await expect(page.locator("#playground")).toContainText("Height 46 px");
  await expect(page.locator("#playground")).toContainText(/Gap \d/);
  // All eleven shades are there, and a full-width button fills the screen you picked.
  await expect(page.getByRole("group", { name: "Shade", exact: true }).getByRole("button")).toHaveText(["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"]);
  await choose("Width", "Full");
  await choose("Screen width", "Tablet");
  await expect(page.locator("#playground [data-screen-switch]")).toContainText("768 px wide");
  await expect.poll(() => btn.evaluate((el: HTMLElement) => el.offsetWidth)).toBeGreaterThan(600);
  await expect(code).toContainText("block");
  await choose("Width", "Fits");
  // The states of the pointer and the keyboard show without either, and stay out of the code.
  await choose("State", "Focus");
  await expect.poll(() => btn.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("0px 0px 0px 4px");
  await expect(code).not.toContainText("is-focus");
  await choose("State", "Loading");
  await expect(btn).toBeDisabled();
  await expect(code).toContainText("loading");
  expect(errors).toEqual([]);
});

test("Button: three steps to add it, and a folder name of your own that all code follows", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = watchErrors(page);
  await page.goto("/components/button");
  const steps = page.locator("#setup .cx-steps > li");
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await expect(steps).toHaveCount(2); // plain HTML has no component file to save
  await page.locator("#setup").getByRole("button", { name: "Blade", exact: true }).click();
  await expect(steps).toHaveCount(3);
  // The window shows where the line goes; only the line itself is copied.
  await expect(steps.nth(0).locator("pre")).toContainText("<head>");
  await steps.nth(0).getByRole("button", { name: "Copy the ui.css line" }).click();
  expect(await copied()).toBe(`<link rel="stylesheet" href="{{ asset('css/ui.css') }}">`);

  await steps.nth(1).getByLabel("Your folder").fill("Shop");
  await expect(steps.nth(1)).toContainText("<x-shop.button>");
  await expect(steps.nth(1).locator("pre")).toContainText("<x-shop.icon");
  await steps.nth(2).getByRole("button", { name: "Copy the button" }).click();
  expect(await copied()).toBe('<x-shop.button type="submit">Save order</x-shop.button>');
  await expect(page.locator("#playground pre code")).toHaveText("<x-shop.button>Save order</x-shop.button>");
  // It stays for the other pages, and no folder at all works too.
  await page.goto("/components/divider");
  await expect(page.locator("#files")).toContainText("resources/views/components/shop/divider.blade.php");
  await page.goto("/components/button");
  await steps.nth(1).getByLabel("Your folder").fill("");
  await expect(steps.nth(1)).toContainText("<x-button>");
  await steps.nth(2).getByRole("button", { name: "Copy the button" }).click();
  expect(await copied()).toBe('<x-button type="submit">Save order</x-button>');
  expect(errors).toEqual([]);
});

test("Button shows what it can do once, ends where it began, and a click ends it at once", async ({ page }) => {
  await page.goto("/components/button");
  const style = page.getByRole("group", { name: "Style", exact: true });
  const on = style.locator('[aria-pressed="true"]');
  await expect(on).toHaveText("Soft", { timeout: 20_000 });
  await expect(page.getByRole("group", { name: "Size", exact: true }).locator('[aria-pressed="true"]')).toHaveText("Large");
  await expect(page.locator("#playground pre code")).toHaveText('<button type="button" class="ui-btn">Save order</button>');
  await page.reload();
  await expect(on).toHaveText("Soft", { timeout: 20_000 });
  await style.getByRole("button", { name: "Ghost" }).click();
  await page.waitForTimeout(3000);
  await expect(page.locator("#playground pre code")).toHaveText('<button type="button" class="ui-btn ui-btn-ghost">Save order</button>');
});

test("Button's examples: sizes by screen width, and code that opens under it, in HTML or Blade", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/components/button");
  const wide = page.getByRole("article", { name: "Button: Size by screen width" });
  await wide.scrollIntoViewIfNeeded();
  const btn = wide.frameLocator("iframe").locator(".ui-btn");
  const tall = () => btn.evaluate((el: HTMLElement) => el.offsetHeight, null, { timeout: 5000 });
  await slow.poll(tall).toBe(32);
  await expect(page.locator(".cx-card").filter({ has: wide }).locator("[data-screen-switch]")).toContainText("375 px wide");
  await page.getByRole("group", { name: "Size by screen width: width" }).getByRole("button", { name: "Tablet" }).click();
  await expect.poll(tall).toBe(46);

  await page.getByRole("button", { name: "Code for Colours", exact: true }).click();
  await expect(page.locator("#colours-code code")).toContainText('class="ui-btn ui-btn-danger"');
  // HTML or Blade is one choice for the whole page.
  await page.getByRole("group", { name: "Colours: HTML or Blade", exact: true }).getByRole("button", { name: "Blade" }).click();
  await expect(page.locator("#colours-code code")).toContainText('<x-ui.button color="danger">');
  await expect(page.locator("#playground pre code")).toHaveText("<x-ui.button>Save order</x-ui.button>");
  await page.getByRole("group", { name: "Code to show" }).getByRole("button", { name: "HTML" }).click();
  // A drawing is cut short on the screen, not in what is copied.
  await page.getByRole("button", { name: "Copy HTML for With an icon" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/<path d="[^"]{40,}"/);
  // Its links stay on the page.
  const link = page.getByRole("article", { name: "Button: As a link" });
  await link.scrollIntoViewIfNeeded();
  await expect(link.frameLocator("iframe").getByRole("link", { name: "Back" })).toHaveAttribute("href", "#");
});

test("the examples on Button follow the site's dark mode until light or dark is picked", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/components/button");
  const mode = page.getByRole("group", { name: "Light or dark examples" });
  await expect(mode.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  await mode.getByRole("button", { name: "Light" }).click();
  await page.reload();
  await expect(mode.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
});

test("Bootstrap only: no Tailwind file or switch, and a ui.css from the old Tailwind file still opens", async ({ page, request }) => {
  const errors = watchErrors(page);
  expect((await request.get("/ui-tailwind.css")).status()).toBe(404);
  const old = (await (await request.get("/ui.css")).text())
    .replace(/^\/\*! ui\.css · Default · version [\d.]+ ·/, "/*! ui.css (Tailwind v4) · Wind shop · version 6 ·")
    .replace('"name":"Default"', '"name":"Wind shop"')
    .replace('"breakpointPreset":"bootstrap"', '"breakpointPreset":"tailwind"')
    .replace(/"breakpoints":\{[^}]*\}/, '"breakpoints":{"sm":640,"md":768,"lg":1024,"xl":1280,"xxl":1536}');
  expect(old).toMatch(/^\/\*! ui\.css \(Tailwind v4\) · Wind shop · version 6 ·/);
  expect(old).toContain('"breakpointPreset":"tailwind"');

  await page.goto("/components/button");
  await expect(page.getByRole("group", { name: "Framework" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "ui.css (default look)" })).toHaveAttribute("href", "/ui.css");
  await page.getByLabel("Open a ui.css file").setInputFiles({ name: "ui.css", mimeType: "text/css", buffer: Buffer.from(old) });
  await expect(page.getByLabel("Theme for the examples")).toHaveText("Wind shop");
  // Its settings are read; nothing says it's out of date (it's feature number 6).
  await expect(page.getByRole("status").filter({ hasText: "Download the updated ui.css" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("full-screen layouts don't make their preview grow forever", async ({ page }) => {
  for (const [path, article] of [
    ["/components/layout", "Page layout: A page"],
    ["/components/auth-layout", "Login page layout: Log in"],
  ]) {
    await page.goto(path);
    const box = page.getByRole("article", { name: article, exact: true });
    await box.scrollIntoViewIfNeeded();
    const frame = box.locator("iframe");
    await slow(box.frameLocator("iframe").locator(".ui-card")).toBeVisible();
    const height = () => frame.evaluate((f) => f.getBoundingClientRect().height);
    await page.waitForTimeout(500);
    const first = await height();
    await page.waitForTimeout(1000);
    expect(await height(), path).toBe(first);
    expect(first, path).toBeLessThan(700);
  }
});
