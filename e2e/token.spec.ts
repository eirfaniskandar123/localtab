import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("Token generator: formats, length, how many, starting word, .env lines and copying", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = watchErrors(page);
  await page.goto("/token-generator");
  const codes = page.getByRole("list", { name: /^Your tokens?$/ }).locator("code");
  await expect(codes).toHaveCount(1);
  await expect(codes.first()).toHaveText(/^[A-Za-z0-9]{32}$/);
  const first = await codes.first().textContent();
  await page.getByRole("button", { name: "Make a new one" }).click();
  await expect(codes.first()).not.toHaveText(first!);

  await page.getByRole("button", { name: "Hex", exact: true }).click();
  await expect(codes.first()).toHaveText(/^[0-9a-f]{64}$/);
  await page.getByRole("button", { name: "Base64", exact: true }).click();
  await expect(codes.first()).toHaveText(/^[A-Za-z0-9_-]{43}$/);
  await page.getByRole("switch", { name: "Safe for links" }).click();
  await expect(codes.first()).toHaveText(/^[A-Za-z0-9+/]{43}=$/);

  await page.getByRole("button", { name: "Letters", exact: true }).click();
  await page.getByRole("textbox", { name: "Length" }).fill("16");
  await page.getByRole("textbox", { name: "Starting word" }).fill("tk_");
  await page.getByRole("textbox", { name: "How many" }).fill("3");
  await expect(codes).toHaveCount(3);
  await expect(codes.first()).toHaveText(/^tk_[A-Za-z0-9]{16}$/);

  await page.getByRole("switch", { name: "As lines for a .env file" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("api key");
  await expect(codes.first()).toHaveText(/^API_KEY_1=tk_[A-Za-z0-9]{16}$/);
  await page.getByRole("button", { name: "Copy all" }).click();
  await expect(page.getByRole("button", { name: "Copied 3" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r/g, "").split("\n")).toEqual(await codes.allTextContents());
  expect(errors).toEqual([]);
});

test("Token generator: fits a small phone, even with the longest token", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/token-generator");
  await page.getByRole("textbox", { name: "Length" }).fill("128");
  const code = page.getByRole("list", { name: "Your token" }).locator("code").first();
  await expect(code).toHaveText(/^[A-Za-z0-9]{128}$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
