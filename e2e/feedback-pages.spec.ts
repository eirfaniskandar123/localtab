import { expect, test, type Page } from "@playwright/test";
import { FEEDBACK_TRY } from "../src/lib/ui-theme/components/feedback-try";
import { FEEDBACK } from "../src/lib/component-guides/feedback";
import { watchErrors } from "./helpers";

/** Each page of Feedback, and what must be drawn in its playground and in its steps. */
const PAGES: [id: string, part: string][] = [
  ["alert", ".ui-alert"],
  ["flash", ".ui-alert"],
  ["toast", ".ui-toast"],
  ["spinner", ".ui-spinner"],
  ["skeleton", ".ui-skeleton"],
  ["tooltip", ".ui-tooltip"],
];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const group = (page: Page, option: string) => stage(page).getByRole("group", { name: option, exact: true });
const choice = (page: Page, option: string, name: string) => group(page, option).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
const lang = (page: Page, name: "HTML" | "Blade") => page.getByRole("group", { name: "Your project uses" }).getByRole("button", { name }).first().click();
/** With less motion nothing plays by itself. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

/** All of it is in its frame: what is in the page, a toast in its corner, and a hint with its arrow. */
const whole = (page: Page, why: string) =>
  expect
    .poll(
      () =>
        frame(page).locator("[data-spot]").evaluate((spot) => {
          const out: string[] = [];
          const see = (name: string, r: { left: number; top: number; right: number; bottom: number }) => {
            if (r.left < 0 || r.top < 0 || Math.round(r.right) > innerWidth || Math.round(r.bottom) > innerHeight) out.push(`${name} ${[r.left, r.top, r.right, r.bottom].map(Math.round)} in ${innerWidth}x${innerHeight}`);
          };
          for (const e of [spot.firstElementChild!, ...spot.querySelectorAll(".ui-toast, .ui-alert, .ui-spinner, .ui-skeleton, button")]) see(e.className || e.tagName, e.getBoundingClientRect());
          for (const e of spot.querySelectorAll(".ui-tooltip-open")) {
            const [box, s] = [e.getBoundingClientRect(), getComputedStyle(e, "::after")];
            // Its place is measured from the button's corner. The room at its sides is margin.
            const left = box.left + parseFloat(s.left) + parseFloat(s.marginLeft);
            const top = box.top + parseFloat(s.top) + parseFloat(s.marginTop);
            see("hint", { left, top, right: left + parseFloat(s.width), bottom: top + parseFloat(s.height) });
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
  test(`Feedback: ${id}, the real thing on top and in the steps, all of it in view at every width`, async ({ page }) => {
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
    if (id === "tooltip") expect(await steps.evaluate((e) => e.getBoundingClientRect().top + parseFloat(getComputedStyle(e, "::after").top))).toBeGreaterThanOrEqual(0);
    const groups = stage(page).locator(".cx-choices").getByRole("group");
    for (const width of [360, 667, 820, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
      await whole(page, `${id} at ${width}`);
      await expect.poll(() => steps.evaluate((e) => Math.round(e.getBoundingClientRect().right) <= innerWidth), `${id} in the steps at ${width}`).toBe(true);
      if (width !== 360 && width !== 1440) continue;
      // The last choice of every option, on top of the ones before it.
      for (let i = 0; i < (await groups.count()); i++) {
        await groups.nth(i).getByRole("button").last().click();
        await whole(page, `${id} at ${width}, option ${i + 1}`);
        await filled(page, `${id} at ${width}, option ${i + 1}`);
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}, last choices`).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
  });

test("Alert and toast: Close takes it away, a button brings it back, and so does another choice", async ({ page }) => {
  const errors = watchErrors(page);
  await calm(page);
  await page.goto("/components/alert");
  const alert = frame(page).locator(".ui-alert");
  await choice(page, "Close", "Yes").click();
  await alert.getByRole("button", { name: "Close" }).click();
  await expect(alert).toHaveCount(0);
  await frame(page).getByRole("button", { name: "Show it again" }).click();
  await expect(alert).toBeVisible();
  await alert.getByRole("button", { name: "Close" }).click();
  await choice(page, "Colour", "Danger").click();
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(code(page)).toContainText('data-bs-dismiss="alert"');
  // The example that can be closed does close.
  const example = page.getByRole("article", { name: "Alert: Can be closed" });
  await example.scrollIntoViewIfNeeded();
  await example.locator("iframe").contentFrame().getByRole("button", { name: "Close" }).click();
  await expect(example.locator("iframe").contentFrame().locator(".ui-alert")).toHaveCount(0);

  await page.goto("/components/toast");
  const toast = frame(page).locator(".ui-toast");
  await toast.getByRole("button", { name: "Close" }).click();
  await expect(toast).toHaveCount(0);
  await expect(stage(page).locator(".cx-said")).toHaveText("Press Save order to see it again.");
  await frame(page).getByRole("button", { name: "Save order" }).click();
  await expect(toast).toHaveCount(1);
  await choice(page, "Toasts", "Two").click();
  await expect(toast).toHaveCount(2);
  const [a, b] = await toast.evaluateAll((all) => all.map((t) => t.getBoundingClientRect().toJSON() as DOMRect));
  expect(a.bottom).toBeLessThanOrEqual(b.top);
  expect(errors).toEqual([]);
});

test("Flash messages: the line for the controller follows the message, and it shows once", async ({ page }) => {
  await calm(page);
  await page.goto("/components/flash");
  const controller = code(page).nth(1);
  await expect(controller).toContainText("->with('success', 'Order #1042 is saved.');");
  await choice(page, "Message", "Two at once").click();
  await expect(frame(page).locator(".ui-alert")).toHaveCount(2);
  await expect(controller).toContainText("->with('warning', 'It has no photo yet.');");
  await choice(page, "Page", "The one after that").click();
  await expect(frame(page).locator(".ui-alert")).toHaveCount(0);
  await choice(page, "Message", "Form errors").click();
  await expect(frame(page).getByRole("alert")).toHaveText("Please fix the 2 errors below.");
  await expect(frame(page).locator(".ui-error")).toHaveCount(2);
  await lang(page, "Blade");
  await expect(code(page)).toHaveText("<x-ui.flash />"); // Laravel counts form errors by itself, so there is no controller code.
  // The layout shows it, and a route sends it.
  await expect(page.locator("#setup")).toContainText("resources/views/layouts/app.blade.php");
  await expect(page.locator("#setup")).toContainText("return back()->with('success', 'Order #1042 is saved.');");
});

test("Loading placeholder: the page hardly moves when the text arrives", async ({ page }) => {
  await calm(page);
  await page.goto("/components/skeleton");
  const card = frame(page).locator(".ui-card");
  const height = () => card.evaluate((e) => e.getBoundingClientRect().height);
  for (const n of ["2", "3", "4", "5"]) {
    await choice(page, "Lines", n).click();
    await choice(page, "Display", "Loading").click();
    await expect(card.locator(".ui-skeleton:not(.ui-skeleton-circle)")).toHaveCount(Number(n));
    const before = await height();
    await choice(page, "Display", "Loaded").click();
    await expect(card.locator(".ui-skeleton")).toHaveCount(0);
    expect(Math.abs((await height()) - before), `${n} lines`).toBeLessThanOrEqual(24);
  }
});

test("Tooltip: the options change the hint and the code, and how it comes in is there to try", async ({ page }) => {
  const errors = watchErrors(page);
  await calm(page);
  await page.goto("/components/tooltip");
  const hint = frame(page).locator(".ui-tooltip");
  await expect(hint).toHaveClass(/ui-tooltip-open/);
  await choice(page, "Side", "Right").click();
  await choice(page, "Text", "16 px").click();
  await choice(page, "Colour", "Primary").click();
  await expect(hint).toHaveClass("ui-tooltip ui-tooltip-open ui-tooltip-right ui-tooltip-lg ui-tooltip-primary");
  await choice(page, "Comes in", "Grow").click();
  await expect(hint).toHaveClass("ui-tooltip ui-tooltip-right ui-tooltip-lg ui-tooltip-primary ui-tooltip-grow");
  await expect(choice(page, "Display", "On hover")).toHaveAttribute("aria-pressed", "true");
  const shows = () => hint.evaluate((e) => getComputedStyle(e, "::after").display !== "none");
  expect(await shows()).toBe(false);
  await frame(page).getByRole("button", { name: "Copy link" }).hover();
  await expect.poll(shows).toBe(true);
  await lang(page, "Blade");
  await expect(code(page)).toContainText('placement="right" size="lg" color="primary" transition="grow"');
  await expect(code(page)).not.toContainText("ui-tooltip-open");
  expect(errors).toEqual([]);
});

/** A page of your own, with the files the site gives. */
async function realPage(page: Page, body: string) {
  await page.goto("/ui.css");
  await page.setContent(`<!doctype html><html lang="en"><head><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css"></head><body class="p-4">${body}</body></html>`, { waitUntil: "load" });
}

test("the HTML of a toast works as you paste it: it closes, and it fades and goes after 5 seconds", async ({ page }) => {
  const { make, start } = FEEDBACK_TRY.toast;
  const toast = page.locator(".ui-toast");
  await realPage(page, make({ ...start, many: "two", hides: "no" }).html);
  await toast.first().getByRole("button", { name: "Close" }).click();
  await expect(toast).toHaveCount(1);
  await page.clock.install();
  await realPage(page, make({ ...start, many: "two" }).html);
  await page.clock.runFor(4900);
  await expect(toast).toHaveCount(2);
  await page.clock.runFor(200);
  await expect(toast.first()).toHaveClass(/is-hiding/);
  await expect.poll(() => toast.first().evaluate((t) => Number(getComputedStyle(t).opacity))).toBeLessThan(0.05);
  await page.clock.runFor(500);
  await expect(toast).toHaveCount(0);
});

test("the icon, the first line and the close button of an alert and a toast stand on one line", async ({ page }) => {
  const long = "A longer message that needs more than one line on a screen this narrow, so it goes on below.";
  const toast = FEEDBACK_TRY.toast.make({ ...FEEDBACK_TRY.toast.start, hides: "no" }).html;
  const alert = FEEDBACK_TRY.alert.make({ ...FEEDBACK_TRY.alert.start, title: "no", close: "yes" }).html;
  await page.setViewportSize({ width: 420, height: 700 });
  await realPage(page, [toast, alert].flatMap((h) => [h, h.replace(/(-body">\s*)[^<]+/, `$1${long}`)]).join("").replace(/class="ui-toasts"/g, "").replace(/ui-tooltip/g, ""));
  const off = await page.locator(".ui-toast, .ui-alert").evaluateAll((all) =>
    all.map((e) => {
      const mid = (r: DOMRect) => r.top + r.height / 2;
      const words = document.createRange();
      words.selectNodeContents(e.querySelector("[class$=-body]")!);
      const line = mid(words.getClientRects()[0]);
      return [mid(e.querySelector("svg")!.getBoundingClientRect()) - line, mid(e.querySelector("button")!.getBoundingClientRect()) - line];
    }),
  );
  expect(off).toHaveLength(4);
  for (const [icon, button] of off) {
    expect(Math.abs(icon)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(button)).toBeLessThanOrEqual(1.5);
  }
});

test("the guide's script shows a toast after a click", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }));
  const guide = FEEDBACK.toast.find((g) => g.h === "After a click")!.code!.code;
  const { make, start } = FEEDBACK_TRY.toast;
  // Its two tags, as Laravel writes them.
  const html = guide.replace(/<x-ui\.button[^]*?<\/x-ui\.button>/, '<button type="button" onclick="copyLink()">Copy link</button>').replace(/<x-ui\.toast[^]*?<\/x-ui\.toast>/, make({ ...start, hides: "no" }).html);
  await page.clock.install();
  await realPage(page, html);
  const toast = page.locator(".ui-toast");
  await expect(toast).toHaveCount(0);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(toast).toBeVisible();
  await page.clock.runFor(5100);
  await expect(toast).toHaveCount(0);
});
