import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { watchErrors } from "./helpers";

test("Statistics calculator: one set, a CSV column, and comparing two sets", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/statistics-calculator");
  const result = page.getByRole("complementary", { name: "Result" });
  await page.getByRole("textbox", { name: "Your numbers" }).fill("1 2 3 4 5 6 7 8 9 10 n/a");
  await expect(page.getByText("10 numbers. Skipped 1 that isn't a number: n/a")).toBeVisible();
  await expect(result).toContainText("Average5.50");
  await expect(result).toContainText("Half of your numbers sit between 3.25 and 7.75.");
  await expect(page.getByRole("img", { name: /^Histogram of 10 numbers/ })).toBeVisible();
  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(result).toContainText("Spread2.87");

  // A CSV: number columns become choices.
  await page.locator('input[type="file"]').setInputFiles({ name: "scores.csv", mimeType: "text/csv", buffer: Buffer.from("name,before,after\nAna,10,11\nBo,12,14\nCy,14,17\n") });
  await expect(page.getByRole("group", { name: "Column" }).getByRole("button")).toHaveCount(2);
  await expect(page.getByRole("textbox", { name: "Your numbers" })).toHaveValue("10\n12\n14");

  // Compare the two columns as the same people, twice.
  await page.getByRole("button", { name: "Compare two sets" }).click();
  await page.getByRole("button", { name: "Same people, twice" }).click();
  await expect(result).toContainText("After averages 2.00 higher than before, pair by pair.");
  await expect(result).toContainText("p value0.074");
  const [dl] = await Promise.all([page.waitForEvent("download"), result.getByRole("button", { name: "CSV" }).click()]);
  const csv = readFileSync(await dl.path(), "utf8");
  expect(csv).toContain("p value,0.074,two-sided");
  expect(errors).toEqual([]);
});

test("Statistics calculator: thousands commas, typed and from a CSV", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/statistics-calculator");
  const box = page.getByRole("textbox", { name: "Your numbers" });
  const result = page.getByRole("complementary", { name: "Result" });

  await box.fill("1,200 1,350 980");
  await expect(page.getByText("3 numbers. 1,200 is read as 1200. To separate numbers, put a space after each comma.")).toBeVisible();
  await expect(result).toContainText("Sum3,530.00");
  await box.fill("1,200");
  await expect(page.getByText("2 numbers. 1,200 is read as 1 and 200. For one number, leave out the comma.")).toBeVisible();
  await box.fill("165,172,180");
  await expect(page.getByText("3 numbers.", { exact: true })).toBeVisible();

  const csv = 'item,price,stock\nA,"1,200","120,300"\nB,980,"250,100"\nC,n/a,"99,500"\n';
  await page.locator('input[type="file"]').setInputFiles({ name: "shop.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(box).toHaveValue("1200\n980\n");
  await expect(page.getByText("Left out 1 cell that isn't a number: n/a")).toBeVisible();
  await page.getByRole("group", { name: "Column" }).getByRole("button", { name: /^stock/ }).click();
  await expect(box).toHaveValue("120300\n250100\n99500");
  await expect(page.getByText(/^Left out/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Statistics calculator: pairs stay on their own rows", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/statistics-calculator");
  const result = page.getByRole("complementary", { name: "Result" });
  await page.locator('input[type="file"]').setInputFiles({ name: "gaps.csv", mimeType: "text/csv", buffer: Buffer.from("before,after\n10,11\n,50\n30,\n40,42\n") });
  await page.getByRole("button", { name: "Compare two sets" }).click();

  // Different people: every number counts.
  await expect(result).toContainText("before26.67average");
  await expect(result).toContainText("3 numbers");

  // The same people: only rows with both numbers.
  await page.getByRole("button", { name: "Same people, twice" }).click();
  await expect(page.getByText("2 pairs, matched line by line. Left out 2 lines with a number on one side only.")).toBeVisible();
  await expect(result).toContainText("before25.00average");
  await expect(result).toContainText("after26.50average");
  await expect(result).toContainText("After averages 1.50 higher than before, pair by pair.");

  // An edit survives switching back and forth.
  const first = page.getByRole("textbox", { name: "before" });
  await first.fill("10\n45\n\n40");
  await page.getByRole("button", { name: "Different people" }).click();
  await page.getByRole("button", { name: "Same people, twice" }).click();
  await expect(first).toHaveValue("10\n45\n\n40");
  await expect(page.getByText("3 pairs, matched line by line.", { exact: true })).toBeVisible();

  // On one line they pair in order, so a skipped value gets a warning.
  await first.fill("10 n/a 30 40");
  await page.getByRole("textbox", { name: "after" }).fill("11 50 n/a 41");
  const shifted = page.getByText(/^Pairs are matched in order here, so a skipped value or an empty line may have shifted them\./);
  await expect(shifted).toBeVisible();

  // An empty line in one box only, with fewer lines in the other: also said.
  await first.fill("10\n\n30\n40");
  await page.getByRole("textbox", { name: "after" }).fill("11\n50\n41");
  await expect(shifted).toBeVisible();

  // Three digits either side of a comma: read as two numbers, and said.
  await page.getByRole("button", { name: "One set of numbers" }).click();
  await page.getByRole("textbox", { name: "Your numbers" }).fill("120,300 250,100");
  await expect(page.getByText("4 numbers. 120,300 is read as 120 and 300. For one number, leave out the comma.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Caption helper: counts per app, tidies hashtags, undo, and one app at a time", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/caption-helper");
  const box = page.getByRole("textbox", { name: "Caption" });
  await box.fill("Hi 👋 see https://example.com/some/long/path\n\n#a #b #A #c #d #e #f");
  const fits = page.getByRole("complementary", { name: "Fits on" });
  await expect(fits.getByRole("button", { name: /^X\s*\d/ })).toContainText("/ 280");
  await expect(fits.getByRole("button", { name: /^Instagram/ })).toContainText("7 hashtags: Instagram takes 5.");
  await page.getByRole("button", { name: "Remove repeats" }).click();
  await expect(box).toHaveValue("Hi 👋 see https://example.com/some/long/path\n\n#a #b #c #d #e #f");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(box).toHaveValue(/#A/);
  await page.getByRole("button", { name: "Remove all" }).click();
  await expect(box).toHaveValue("Hi 👋 see https://example.com/some/long/path");
  await expect(fits).toContainText("Fits on every app.");

  // Pick one app from the list: only its row shows, and the preview follows.
  await fits.getByRole("combobox", { name: "Show" }).click();
  await page.getByRole("option", { name: "Threads" }).click();
  await expect(fits.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "How it looks on Threads" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Safe zones: presets, edges, a picture of your own and the guide PNG", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/safe-zones");
  await expect(page.getByText("1080 × 1920 · safe area 900 × 1400")).toBeVisible();
  await page.getByRole("button", { name: "TikTok" }).click();
  await expect(page.getByText("safe area 900 × 1492")).toBeVisible();
  await page.getByRole("button", { name: "Top bigger" }).click();
  await expect(page.getByLabel("Top", { exact: true })).toHaveValue("118");
  await expect(page.getByText("safe area 900 × 1482")).toBeVisible();
  await page.getByRole("button", { name: "Back to the TikTok sizes" }).click();
  await page.getByRole("button", { name: "Feed post 4:5" }).click();
  await expect(page.getByText("1080 × 1350 · the grid shows 1012 × 1350")).toBeVisible();

  // A square picture: the app crops it to fill the screen.
  await page.getByRole("button", { name: "Stories" }).click();
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.locator('input[type="file"]').setInputFiles({ name: "square.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("Your picture is 1 × 1, not 9:16.")).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download guide" }).click()]);
  expect(dl.suggestedFilename()).toBe("safe-zones-stories.png");
  expect(readFileSync(await dl.path()).subarray(1, 4).toString()).toBe("PNG");
  expect(errors).toEqual([]);
});

test("Research has its own page now, with three tools", async ({ page }) => {
  await page.goto("/research-tools");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Research");
  const main = page.getByRole("main");
  for (const name of ["Statistics calculator", "Sample size calculator", "Random groups"]) await expect(main.getByRole("link", { name: new RegExp(`^${name}`) }).first()).toBeVisible();
});
