import { type Page, expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

const IDS = ["checkbox", "colour-field", "date-picker", "file", "input", "radio", "range", "search", "select", "select-menu", "switch", "textarea", "time-picker"];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const choice = (page: Page, option: string, name: string) => stage(page).getByRole("group", { name: option, exact: true }).getByRole("button", { name, exact: true });
const code = (page: Page) => stage(page).locator("pre code");
/** With less motion nothing plays by itself, and what opens is open from the start. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

for (const half of [IDS.slice(0, 7), IDS.slice(7)])
  test(`Form inputs: the real thing on top and in the steps, at every width (${half[0]} to ${half.at(-1)})`, async ({ page }) => {
    const errors = watchErrors(page);
    await calm(page);
    for (const id of half) {
      await page.goto(`/components/${id}`);
      await expect(page.locator(".cx-try").frameLocator("iframe").locator("input,select,textarea").first(), id).toBeAttached();
      const step = page.locator("#setup .cx-result iframe");
      await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
      await expect(step.contentFrame().locator("input,select,textarea").first(), id).toBeAttached();
      for (const width of [360, 667, 820, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
      }
    }
    expect(errors).toEqual([]);
  });

test("Text field: its options change the real field and both codes", async ({ page }) => {
  await calm(page);
  await page.goto("/components/input");
  const field = frame(page).locator(".ui-input");
  await expect(field).toHaveValue("Aisyah Rahman");
  await choice(page, "Beside it", "RM").click();
  // A currency goes with a number.
  await expect(choice(page, "Type", "Number")).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).locator(".ui-input-addon")).toHaveText("RM");
  await choice(page, "State", "Error").click();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(frame(page).locator(".ui-error")).toBeVisible();
  await expect(code(page)).toContainText("is-invalid");
  await expect(stage(page).getByText("In Laravel, the error shows by itself")).toBeVisible();
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code(page)).toContainText('type="number" prefix="RM" value="0"');
  await expect(code(page)).toContainText('error="The price field must be at least 1."');
  await choice(page, "Type", "Email").click();
  await expect(choice(page, "Beside it", "Nothing")).toHaveAttribute("aria-pressed", "true");
  await choice(page, "State", "Disabled").click();
  await expect(field).toBeDisabled();
});

test("Date picker: the option opens it, a day can be picked, and what is off can't open", async ({ page }) => {
  await calm(page);
  await page.goto("/components/date-picker");
  const calendar = frame(page).getByRole("dialog");
  await expect(calendar).toBeVisible();
  // Opening it doesn't take the keyboard into the frame, or move the page.
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("IFRAME");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await choice(page, "Pick", "First and last day").click();
  await expect(calendar).toBeVisible();
  await expect(code(page)).toContainText("data-ui-date-range");
  await choice(page, "Pick", "One day").click();
  await frame(page).locator('[data-day="2026-12-24"]').click();
  await expect(calendar).toBeHidden();
  await expect(choice(page, "Calendar", "Closed")).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).locator(".ui-date-value")).toContainText("24");
  await choice(page, "Calendar", "Open").click();
  await expect(calendar).toBeVisible();
  await choice(page, "State", "Disabled").click();
  await expect(calendar).toBeHidden();
  await expect(frame(page).locator(".ui-date-button")).toBeDisabled();
  await choice(page, "Calendar", "Open").click();
  await expect(choice(page, "State", "Normal")).toHaveAttribute("aria-pressed", "true");
  await expect(calendar).toBeVisible();
});

test("Date picker, select menu, time picker: all of what opens is inside its frame", async ({ page }) => {
  await calm(page);
  for (const width of [360, 1366])
    for (const [id, option, names, part] of [
      ["date-picker", "Pick", ["One day", "First and last day"], ".ui-date-pop"],
      ["select-menu", "Choices", ["With dots", "In groups", "With search"], ".ui-select-pop"],
      ["time-picker", "Quick times", ["None", "Yes"], ".ui-time-pop"],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/components/${id}`);
      for (const name of names) {
        await choice(page, option, name).click();
        const pop = frame(page).locator(part);
        await expect(pop).toBeVisible();
        await expect
          .poll(() => pop.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= document.documentElement.clientWidth; }), `${id}, ${name} at ${width}`)
          .toBe(true);
      }
    }
});

test("Range and file: they react as on your page", async ({ page }) => {
  await calm(page);
  await page.goto("/components/range");
  await frame(page).locator("input[type=range]").fill("35");
  await expect(frame(page).locator("output")).toHaveText("35");
  await page.goto("/components/file");
  const picture = frame(page).locator("img");
  await expect(picture).toBeHidden();
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await frame(page).locator("input[type=file]").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: png });
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(1);
  await choice(page, "Takes", "PDF").click();
  await expect(frame(page).locator("input[type=file]")).toHaveAttribute("accept", ".pdf");
  await expect(picture).toHaveCount(0);
  await expect(choice(page, "Preview", "None")).toHaveAttribute("aria-pressed", "true");
});

test("Checkbox: a choice wins over what was ticked by hand", async ({ page }) => {
  await calm(page);
  await page.goto("/components/checkbox");
  const gift = frame(page).getByRole("checkbox", { name: "Gift wrap this order" });
  await expect(gift).toBeChecked();
  await gift.uncheck();
  await choice(page, "Ticked", "Both").click();
  await expect(gift).toBeChecked();
  await expect(frame(page).getByRole("checkbox", { name: "Send me offers" })).toBeChecked();
});

test("Select menu: it opens by itself once, and ends where it began", async ({ page }) => {
  await page.goto("/components/select-menu");
  await expect(frame(page).getByRole("listbox")).toBeVisible({ timeout: 10_000 });
  await expect(choice(page, "Choices", "In groups")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(choice(page, "Choices", "With dots")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(frame(page).getByRole("listbox")).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("IFRAME");
});

test("Form inputs: the step shows a form of your own, with only the component lit", async ({ page }) => {
  await calm(page);
  await page.goto("/components/file");
  await page.locator("#setup").getByRole("button", { name: "Blade" }).first().click();
  const step = page.locator("#setup .cx-result pre");
  await expect(step.locator("[data-line=yours]").first()).toContainText('enctype="multipart/form-data"');
  await expect(step.locator("[data-line=add]")).toHaveCount(1);
  await page.goto("/components/date-picker");
  await expect(page.locator("#setup").getByRole("heading", { name: "Link ui.css and ui.js once" })).toBeVisible();
});

test("Examples: a field that opens makes room for it, below the field", async ({ page }) => {
  await calm(page);
  for (const [id, example, part] of [["date-picker", "range", ".ui-date-pop"], ["time-picker", "times", ".ui-time-pop"], ["select-menu", "groups", ".ui-select-pop"]]) {
    await page.goto(`/components/${id}`);
    const box = page.locator(`#${example} iframe`);
    await page.locator(`#${example}`).scrollIntoViewIfNeeded();
    const button = box.contentFrame().locator("[aria-haspopup]").first();
    await expect(button).toBeVisible();
    // Closed, it is as tall as the field, also when a finger scrolls past it.
    await box.contentFrame().locator("body").dispatchEvent("pointerdown");
    await page.waitForTimeout(200);
    expect((await box.boundingBox())!.height, id).toBeLessThan(200);
    await button.click();
    const pop = box.contentFrame().locator(part);
    await expect(pop).toBeVisible();
    expect(await pop.evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.top > e.parentElement!.getBoundingClientRect().top; }), id).toBe(true);
  }
});

test("Radio group and date picker: nothing looks filled before you pick, and an error is not covered", async ({ page }) => {
  await calm(page);
  await page.goto("/components/radio");
  await choice(page, "State", "Error").click();
  const radio = frame(page).getByRole("radio").first();
  await expect(radio).not.toBeChecked();
  await expect(radio).toHaveCSS("background-image", "none");
  const [fill, ground] = await radio.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).borderColor]);
  expect(fill).not.toBe(ground);
  await page.goto("/components/date-picker");
  await expect(frame(page).getByRole("dialog")).toBeVisible();
  await choice(page, "State", "Error").click();
  await expect(frame(page).getByRole("dialog")).toBeHidden();
  await expect(frame(page).locator(".ui-error")).toBeVisible();
});
