import { type Page, expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

const IDS = ["button-group", "dropdown", "dropdown-item", "modal", "confirm-delete"];
const stage = (page: Page) => page.locator("#playground");
const frame = (page: Page) => page.frameLocator("iframe[title='Playground preview']");
const choice = (page: Page, option: string, name: string) => stage(page).getByRole("group", { name: option, exact: true }).getByRole("button", { name, exact: true });
/** It opens by itself once. With less motion it is open from the start, and nothing moves. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

test("Actions: each page shows the real thing, on top and in its steps, and fits every width", async ({ page }) => {
  const errors = watchErrors(page);
  await calm(page);
  const seen: Record<string, [top: string, step: string]> = {
    "button-group": [".ui-btn-group", ".ui-btn-group"],
    dropdown: [".ui-menu", ".ui-menu"],
    "dropdown-item": [".dropdown-item", ".dropdown-item"],
    modal: [".modal-content", ".modal-content"],
    "confirm-delete": [".modal-content", ".ui-btn-danger"],
  };
  for (const id of IDS) {
    await page.goto(`/components/${id}`);
    await expect(page.locator(".cx-try").frameLocator("iframe").locator(seen[id][0]).first(), id).toBeVisible();
    await page.locator("#setup .cx-result").scrollIntoViewIfNeeded();
    const step = page.locator("#setup .cx-result iframe");
    const part = step.contentFrame().locator(seen[id][1]).first();
    await expect(part, id).toBeVisible();
    // All of it is inside its frame.
    await expect.poll(async () => { const [f, p] = [await step.boundingBox(), await part.boundingBox()]; return p!.y >= f!.y && p!.y + p!.height <= f!.y + f!.height; }, id).toBe(true);
    for (const width of [360, 667, 820, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${id} at ${width}`).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});

test("Dropdown: the options open it, line it up and change its button and its code", async ({ page }) => {
  await calm(page);
  await page.goto("/components/dropdown");
  const menu = frame(page).locator(".ui-menu");
  const button = frame(page).locator("[data-bs-toggle]");
  const code = stage(page).locator("pre code");
  await expect(menu).toBeVisible();
  const left = async () => Math.round((await menu.boundingBox())!.x - (await button.boundingBox())!.x);
  expect(await left()).toBe(0);
  // It stays open while its options change.
  await choice(page, "Lines up", "Right").click();
  await expect.poll(left).toBeLessThan(-20);
  await expect(code).toContainText("dropdown-menu-end");
  await choice(page, "Button", "Icon").click();
  await expect(button).toHaveAttribute("aria-label", "Actions");
  await expect(menu).toBeVisible();
  await choice(page, "Menu", "Closed").click();
  await expect(menu).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  // Its own button opens it too, and the option follows.
  await button.click();
  await expect(menu).toBeVisible();
  await expect(choice(page, "Menu", "Open")).toHaveAttribute("aria-pressed", "true");
  await stage(page).getByRole("group", { name: "Code to show" }).getByRole("button", { name: "Blade" }).click();
  await expect(code).toContainText('<x-ui.dropdown label="Actions" size="sm" icon-only align="end">');
});

test("Pop-up: it opens and closes from the page and from the options, in every size", async ({ page }) => {
  await calm(page);
  await page.goto("/components/modal");
  const box = frame(page).locator(".modal-content");
  await expect(box).toBeVisible();
  const wide = () => box.evaluate((e) => (e as HTMLElement).offsetWidth);
  for (const [name, px] of [["Small", 300], ["Large", 800], ["Extra large", 1140], ["Normal", 500]] as const) {
    await choice(page, "Size", name).click();
    await expect.poll(wide, name).toBe(px);
  }
  await frame(page).getByRole("button", { name: "Cancel" }).click();
  await expect(box).toBeHidden();
  await expect(choice(page, "Pop-up", "Closed")).toHaveAttribute("aria-pressed", "true");
  await frame(page).getByRole("button", { name: "Change address" }).click();
  await expect(box).toBeVisible();
  // Closed and opened again at once: it is open, over one dark area.
  await choice(page, "Pop-up", "Closed").click();
  await choice(page, "Pop-up", "Open").click();
  await page.waitForTimeout(700);
  await expect(box).toBeVisible();
  await expect(frame(page).locator(".modal-backdrop")).toHaveCount(1);
  await choice(page, "Inside", "Message").click();
  await expect(box).toContainText("Orders placed before 2 pm");
  // On a phone every size is as wide as the screen, and the page says so.
  await expect(stage(page).getByText("On a phone, every size")).toHaveCount(0);
  await stage(page).getByRole("button", { name: "Phone" }).click();
  await expect(stage(page).getByText("On a phone, every size is as wide as the screen.")).toBeVisible();
});

test("Confirm delete: the question opens from its row, and reads from the left", async ({ page }) => {
  await calm(page);
  await page.goto("/components/confirm-delete");
  await expect(frame(page).locator(".modal-content")).toBeVisible();
  expect(await frame(page).locator(".modal-body").evaluate((e) => getComputedStyle(e).textAlign)).toBe("left");
  await frame(page).getByRole("button", { name: "Keep it" }).click();
  await expect(frame(page).locator(".modal-content")).toBeHidden();
  await frame(page).getByRole("button", { name: "Delete" }).first().click();
  await expect(frame(page).getByRole("heading", { name: "Delete order #1042?" })).toBeVisible();
  // The step for a page of your own has the whole row, and only the component is lit.
  await page.locator("#setup").getByRole("button", { name: "Blade" }).first().click();
  const code = page.locator("#setup .cx-result pre");
  await expect(code.locator("[data-line=yours]").first()).toContainText("@foreach");
  await expect(code.locator("[data-line=add]")).toHaveCount(3);
});

test("Dropdown: it opens by itself once, when it is on the screen", async ({ page }) => {
  await page.goto("/components/dropdown");
  await expect(choice(page, "Menu", "Closed")).toHaveAttribute("aria-pressed", "true");
  await expect(frame(page).locator(".ui-menu")).toBeVisible({ timeout: 10_000 });
  // It ends where it began, with the menu open.
  await expect(choice(page, "Lines up", "Right")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(choice(page, "Lines up", "Left")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(choice(page, "Menu", "Open")).toHaveAttribute("aria-pressed", "true");
});

test("Button group: a click moves the choice", async ({ page }) => {
  await page.goto("/components/button-group");
  const week = page.locator("#preview").frameLocator("iframe").getByRole("button", { name: "Week" });
  await expect(week).toHaveAttribute("aria-pressed", "false");
  await week.click();
  await expect(week).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#preview").frameLocator("iframe").locator("[aria-pressed=true]")).toHaveCount(1);
});
