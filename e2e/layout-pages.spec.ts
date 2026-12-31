import { expect, test, type Page } from "@playwright/test";
import { layoutHtml, panelHtml } from "../src/lib/ui-theme/components/layout";
import { watchErrors } from "./helpers";

/** Each page of Layout, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["layout", ".ui-shell .ui-card"],
  ["page-header", ".ui-page-header"],
  ["auth-layout", ".ui-auth .ui-card"],
  ["offcanvas", ".ui-panel"],
  ["divider", ".ui-divider"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const group = (page: Page, option: string) => stage(page).getByRole("group", { name: option, exact: true });
const choice = (page: Page, option: string, name: string) => group(page, option).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
const lang = (page: Page, name: "HTML" | "Blade") => page.getByRole("group", { name: "Your project uses" }).getByRole("button", { name }).first().click();
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

/** Everything in the display is in view: nothing is cut off at the bottom or wider than the frame. */
const whole = (page: Page, why: string) =>
  expect
    .poll(
      () =>
        frame(page).locator("[data-spot]").evaluate((spot) => {
          const out: string[] = [];
          // An open panel is over the page, and slides in from outside it.
          const panel = spot.querySelector(".offcanvas.show");
          for (const e of (panel ?? spot).querySelectorAll("h1, h2, h3, p, a, button, input, select, td, .ui-alert, .ui-card, .ui-divider")) {
            if (!panel && e.closest(".offcanvas")) continue;
            const r = e.getBoundingClientRect();
            if (r.width && (r.left < 0 || r.top < 0 || Math.floor(r.right) > innerWidth || Math.floor(r.bottom) > innerHeight)) out.push(`${e.tagName} ${e.className} ${[r.left, r.top, r.right, r.bottom].map(Math.round)} in ${innerWidth}x${innerHeight}`);
          }
          if (document.documentElement.scrollWidth > innerWidth) out.push("scrolls sideways");
          return out;
        }),
      why,
    )
    .toEqual([]);

/** The options fill their box: no empty cell beside one of them. */
const filled = (page: Page, why: string) =>
  expect
    .poll(() => stage(page).locator(".cx-choices").evaluate((e) => { const area = (x: Element) => x.getBoundingClientRect().width * x.getBoundingClientRect().height; return [...e.children].reduce((n, x) => n + area(x), 0) / area(e); }), why)
    .toBeGreaterThan(0.97);

for (const [id, part] of PAGES)
  test(`Layout: ${id}, the real thing on top and in the steps, all of it in view at every width`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto(`/components/${id}`);
    await expect(frame(page).locator(part).first(), id).toBeVisible();
    await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
    const steps = page.locator("#setup .cx-result iframe").contentFrame().locator(part).first();
    await expect(steps, id).toBeVisible();
    // Its frame is as tall as it is.
    await expect.poll(() => steps.evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight), `${id} in the steps`).toBe(true);
    const groups = stage(page).locator(".cx-choices").getByRole("group");
    for (const width of [360, 667, 820, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
      await whole(page, `${id} at ${width}`);
      await expect.poll(() => steps.evaluate((e) => Math.round(e.getBoundingClientRect().right) <= innerWidth), `${id} in the steps at ${width}`).toBe(true);
      if (width !== 360 && width !== 1440) continue;
      // Every choice of every option, on top of the ones before it.
      for (let i = 0; i < (await groups.count()); i++)
        for (const button of await groups.nth(i).getByRole("button").all()) {
          await button.click();
          await whole(page, `${id} at ${width}, option ${i + 1}, ${await button.textContent()}`);
          await filled(page, `${id} at ${width}, option ${i + 1}`);
        }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}, last choices`).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
  });

test("Page layout: its links, its light/dark switch and its menu work in the display", async ({ page }) => {
  const errors = watchErrors(page);
  await calm(page);
  await page.goto("/components/layout");
  await frame(page).getByRole("link", { name: "Customers" }).click();
  await expect(frame(page).getByRole("heading", { level: 1 })).toHaveText("Customers");
  await expect(choice(page, "Page", "Customers")).toHaveAttribute("aria-pressed", "true");
  const look = () => frame(page).locator("html").getAttribute("data-bs-theme");
  const was = await look();
  await frame(page).getByRole("button", { name: "Switch light and dark" }).click();
  await expect.poll(look).toBe(was === "dark" ? "light" : "dark");
  await frame(page).getByRole("button", { name: "Switch light and dark" }).click();
  await expect.poll(look).toBe(was);
  // The message comes from the controller, so the page itself stays the same.
  await lang(page, "Blade");
  const before = await code(page).first().textContent();
  await choice(page, "Message", "Yes").click();
  await expect(frame(page).getByRole("status")).toHaveText("Order #1042 is saved.");
  await expect(code(page).first()).toHaveText(before!);
  await expect(code(page).nth(1)).toHaveText("return back()->with('success', 'Order #1042 is saved.');");
  await stage(page).getByRole("button", { name: "Phone", exact: true }).click();
  const menu = frame(page).getByRole("button", { name: "Open the menu" });
  await expect(frame(page).getByRole("link", { name: "Orders" })).toBeHidden();
  await menu.click();
  await expect(frame(page).getByRole("link", { name: "Orders" })).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await whole(page, "with the menu open on a phone");
  expect(errors).toEqual([]);
});

test("the two layouts load the files themselves, so the steps ask for no line, and the HTML is a whole page", async ({ page }) => {
  await calm(page);
  for (const [id, view] of [["layout", "orders"], ["auth-layout", "auth/login"]]) {
    await page.goto(`/components/${id}`);
    const setup = page.locator("#setup");
    const steps = setup.locator(".cx-steps > li");
    await lang(page, "Blade");
    await expect(steps.first()).toContainText("so there is no line to add");
    await expect(steps.first().locator("pre")).toHaveCount(0);
    await expect(steps.first().getByRole("link", { name: /^ui\.js/ })).toHaveAttribute("href", "/ui.js");
    await expect(steps.last()).toContainText(`resources/views/${view}.blade.php`);
    await expect(steps.last().locator("pre")).toContainText(`<x-ui.${id} title=`);
    await lang(page, "HTML");
    await expect(steps.last().locator("pre")).toContainText("<!doctype html>");
    await expect(steps.last().locator("pre")).toContainText('href="css/ui.css"');
    await expect(steps.last().locator("pre")).toContainText("bootstrap.bundle.min.js");
  }
});

test("full-screen layouts don't make their frames grow forever", async ({ page }) => {
  await calm(page);
  for (const id of ["layout", "auth-layout"]) {
    await page.goto(`/components/${id}`);
    await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
    await expect(page.locator("#setup .cx-result iframe").contentFrame().locator(".ui-card")).toBeVisible();
    const heights = () => page.locator("#playground iframe, #setup .cx-result iframe").evaluateAll((all) => all.map((f) => Math.round(f.getBoundingClientRect().height)));
    await page.waitForTimeout(500);
    const first = await heights();
    expect(first).toHaveLength(2);
    await page.waitForTimeout(1500);
    expect(await heights(), id).toEqual(first);
    for (const h of first) expect(h, id).toBeLessThan(700);
  }
});

test("Login page: the line below goes to the other page, and a mistake shows what Laravel shows", async ({ page }) => {
  await calm(page);
  await page.goto("/components/auth-layout");
  await frame(page).getByRole("link", { name: "Sign up" }).click();
  await expect(frame(page).getByRole("heading", { level: 1 })).toHaveText("Make an account");
  await expect(choice(page, "Page", "Sign up")).toHaveAttribute("aria-pressed", "true");
  await choice(page, "Page", "Log in").click();
  await choice(page, "Mistake", "Yes").click();
  await expect(frame(page).getByRole("alert")).toHaveText("Please fix the error below.");
  await expect(frame(page).getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(code(page).nth(1)).toContainText("->withErrors(['email' => 'That email or password is wrong.'])");
  await lang(page, "Blade");
  await expect(code(page).first()).not.toContainText("wrong");
});

for (const width of [390, 1440])
  test(`Side panel at ${width}: its button, Close, Escape, the page beside it and the option open and close it`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/components/offcanvas");
    const f = frame(page);
    const panel = f.locator(".ui-panel");
    const dark = f.locator(".offcanvas-backdrop");
    // With less motion it starts open.
    await expect(panel).toHaveClass(/show/);
    await expect(panel).toHaveAttribute("role", "dialog");
    const shut = async () => {
      await expect(choice(page, "Side panel", "Closed")).toHaveAttribute("aria-pressed", "true");
      await expect(dark).toHaveCount(0);
      await expect(panel).toBeHidden();
      await expect(choice(page, "Side panel", "Closed")).toHaveAttribute("aria-pressed", "true");
    };
    const open = async () => {
      await f.getByRole("button", { name: "Filters" }).click();
      await expect(panel).toBeVisible();
      await expect(choice(page, "Side panel", "Open")).toHaveAttribute("aria-pressed", "true");
      await expect(dark).toHaveCount(1);
    };
    await f.getByRole("button", { name: "Close" }).click();
    await shut();
    await open();
    await f.getByLabel("Status").press("Escape");
    await shut();
    await open();
    await page.locator("#playground iframe").evaluate((e) => e.scrollIntoView({ block: "center" }));
    await dark.click({ position: { x: 10, y: 200 } });
    await shut();
    await choice(page, "Side panel", "Open").click();
    // Another side while it is open: it stays open, and stands at that edge.
    for (const [name, edge] of [["Left", "left"], ["Top", "top"], ["Bottom", "bottom"], ["Right", "right"]]) {
      await choice(page, "Side", name).click();
      await expect
        .poll(() => panel.evaluate((e, edge) => { const r = e.getBoundingClientRect(); return Math.round({ left: r.left, top: r.top, right: innerWidth - r.right, bottom: innerHeight - r.bottom }[edge]!); }, edge), name)
        .toBe(0);
      await expect(panel).toHaveClass(/show/);
      await whole(page, `${name} at ${width}`);
    }
    await expect(dark).toHaveCount(1);
    await choice(page, "Inside", "Menu").click();
    await expect(code(page)).toContainText('class="offcanvas offcanvas-start ui-panel"');
    await expect(panel.getByRole("link")).toHaveText(["Orders", "Customers", "Settings"]);
    await choice(page, "Side panel", "Closed").click();
    await shut();
    expect(errors).toEqual([]);
  });

test("on a phone, the display keeps its height while it plays, so nothing below it moves", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of ["layout", "page-header", "auth-layout", "divider"]) {
    await page.goto(`/components/${id}`);
    const display = stage(page).locator(".cx-table");
    await expect(frame(page).locator("[data-spot] > *").first()).toBeVisible();
    await display.evaluate((e) => e.scrollIntoView({ block: "center" }));
    // It takes the size of a phone once, as the page loads.
    const height = () => display.evaluate((e) => Math.round(e.getBoundingClientRect().height));
    await expect.poll(async () => { const was = await height(); await page.waitForTimeout(400); return (await height()) - was; }).toBe(0);
    const heights = await display.evaluate(async (e) => {
      const seen = new Set<number>();
      for (const end = performance.now() + 5000; performance.now() < end; await new Promise((r) => setTimeout(r, 100))) seen.add(Math.round(e.getBoundingClientRect().height));
      return [...seen];
    });
    expect(heights, id).toHaveLength(1);
  }
});

test("Divider: words in the middle of the line, and less room around it", async ({ page }) => {
  await calm(page);
  await page.goto("/components/divider");
  const line = frame(page).locator(".ui-divider");
  await expect(line).toHaveText("or");
  const room = () => line.evaluate((e) => getComputedStyle(e).marginTop);
  expect(await room()).toBe("24px");
  await choice(page, "Space", "8 px").click();
  await expect.poll(room).toBe("8px");
  await choice(page, "Text", "None").click();
  await expect(code(page)).toHaveText('<hr class="ui-divider my-2">');
  await lang(page, "Blade");
  await expect(code(page)).toHaveText('<x-ui.divider class="my-2" />');
});

/** A page of your own, with the files the site gives. */
async function realPage(page: Page, body: string, script = false) {
  await page.goto("/ui.css");
  await page.setContent(`<!doctype html><html lang="en"><head><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css"></head><body>${body}</body></html>`, { waitUntil: "load" });
  if (script) await page.addScriptTag({ path: "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js" });
}

test("the HTML of the page layout switches light and dark as you paste it, and remembers it", async ({ page }) => {
  await realPage(page, layoutHtml({ now: "Orders" }));
  const html = page.locator("html");
  await page.getByRole("button", { name: "Switch light and dark" }).click();
  await expect(html).toHaveAttribute("data-bs-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
  await page.getByRole("button", { name: "Switch light and dark" }).click();
  await expect(html).toHaveAttribute("data-bs-theme", "light");
});

test("the top bar of the page layout and the page below it start and end at the same place", async ({ page }) => {
  for (const width of [360, 820, 1200, 1600]) {
    await page.setViewportSize({ width, height: 700 });
    await realPage(page, layoutHtml({ now: "Orders" }));
    const [bar, main] = await page.locator(".ui-navbar > .container, .ui-main").evaluateAll((all) => all.map((e) => { const [r, s] = [e.getBoundingClientRect(), getComputedStyle(e)]; return [r.left + parseFloat(s.paddingLeft), r.right - parseFloat(s.paddingRight)]; }));
    expect(bar, `at ${width}`).toEqual(main);
    // The HTML this page gave before 2.17.2 had Bootstrap's container around the page. It keeps its own lines.
    await realPage(page, layoutHtml({ now: "Orders" }).replace('class="ui-main"', 'class="container py-4"'));
    const [was, old] = await page.locator(".ui-navbar > .container, main.container").evaluateAll((all) => all.map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right, getComputedStyle(e).paddingLeft]));
    expect(was, `the older HTML at ${width}`).toEqual(old);
  }
});

test("with Bootstrap's own JavaScript, the pasted menu and side panel open and close", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await realPage(page, layoutHtml({ now: "Orders" }), true);
  const menu = page.getByRole("button", { name: "Open the menu" });
  const link = page.getByRole("link", { name: "Customers" });
  await expect(link).toBeHidden();
  await menu.click();
  await expect(link).toBeVisible();
  await expect(page.locator("#main-nav")).toHaveClass(/show/);
  await menu.click();
  await expect(link).toBeHidden();

  for (const side of ["end", "start", "top", "bottom"] as const) {
    await realPage(page, panelHtml({ inside: "filters", side }), true);
    const [panel, dark] = [page.locator(".ui-panel"), page.locator(".offcanvas-backdrop")];
    for (const close of [() => panel.getByRole("button", { name: "Close" }).click(), () => page.keyboard.press("Escape"), () => dark.click({ position: side === "top" ? { x: 200, y: 650 } : side === "end" ? { x: 10, y: 300 } : { x: 380, y: 40 } })]) {
      await page.getByRole("button", { name: "Filters" }).click();
      await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
      await expect(panel).toHaveClass(/show(?!ing)/);
      await expect(panel).not.toHaveClass(/showing/);
      await close();
      await expect(panel).toBeHidden();
      await expect(dark).toHaveCount(0);
    }
  }
  expect(errors).toEqual([]);
});

test("the files to save include everything the display's own choices use", async ({ page }) => {
  await calm(page);
  await page.goto("/components/offcanvas");
  await lang(page, "Blade");
  await choice(page, "Inside", "Menu").click();
  const used = [...(await code(page).textContent())!.matchAll(/<x-ui\.([a-z-]+)/g)].map(([, name]) => name);
  expect(used).toContain("sidebar");
  for (const name of used) await expect(page.locator("#files").getByRole("button", { name: `${name}.blade.php`, exact: true }), name).toHaveCount(1);
  await expect(page.locator("#files").getByRole("link", { name: "Get them as one file" })).toHaveAttribute("href", /gear.*package.*users/);
  await page.goto("/components/layout");
  await expect(page.locator("#files").getByRole("link", { name: "Get them as one file" })).toHaveAttribute("href", /plus/);
});

test("a side panel leaves a strip of the page on a phone, and is as tall as its content at the top and bottom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const box = async (side: "end" | "start" | "top" | "bottom") => {
    await realPage(page, panelHtml({ inside: "filters", side }).replace('ui-panel"', 'ui-panel show"'));
    await page.locator(".ui-panel").evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
    return page.locator(".ui-panel").evaluate((e) => ({ ...(e.getBoundingClientRect().toJSON() as DOMRect), cut: e.querySelector(".offcanvas-body")!.scrollHeight - e.querySelector(".offcanvas-body")!.clientHeight }));
  };
  expect(await box("end")).toMatchObject({ width: 342, right: 390, height: 700 });
  expect(await box("start")).toMatchObject({ width: 342, left: 0, height: 700 });
  for (const side of ["top", "bottom"] as const) {
    const b = await box(side);
    expect(b, side).toMatchObject({ width: 390, cut: 0, [side]: side === "top" ? 0 : 700 });
    expect(b.height, side).toBeLessThan(400);
  }
});
