import { expect, type Page, test } from "@playwright/test";
import { png, watchErrors } from "./helpers";

/** The page of a tool that starts with a file (src/components/tool/page). */
const PAGE = "/compress-image";

/** Drops (or pastes) a small picture on something, the way a browser reports it. */
const give = (page: Page, on: string, name: string, type: string, by: "drop" | "paste" = "drop") =>
  page.evaluate(
    async ([on, name, type, by]) => {
      const c = document.createElement("canvas");
      c.width = c.height = 60;
      c.getContext("2d")!.fillRect(0, 0, 30, 30);
      const blob = type.startsWith("image/") ? await new Promise<Blob>((r) => c.toBlob((b) => r(b!), type)) : new Blob(["hello"], { type });
      const data = new DataTransfer();
      data.items.add(new File([blob], name, { type }));
      const el = document.querySelector(on)!;
      if (by === "paste") return void el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData: data }));
      for (const kind of ["dragover", "drop"]) el.dispatchEvent(new DragEvent(kind, { bubbles: true, cancelable: true, dataTransfer: data }));
    },
    [on, name, type, by] as const,
  );

test("the whole folder opens the file picker, by mouse and by keyboard", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(PAGE);
  const box = (await page.locator(".tf-stage").boundingBox())!;
  // The picture, the corners and the words.
  for (const [x, y] of [[0.5, 0.3], [0.04, 0.06], [0.96, 0.96], [0.5, 0.85]]) {
    const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.mouse.click(box.x + box.width * x, box.y + box.height * y)]);
    expect(picker.isMultiple()).toBe(true);
  }
  await page.getByRole("button", { name: "choose images" }).focus();
  const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
  await picker.setFiles([png("a.png")]);
  await expect(page.getByText("1 image", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [where, on] of [["on the folder", ".tf-tool [data-start] button"], ["beside the folder", ".tf-head"]]) {
  test(`a picture dropped ${where} goes in once`, async ({ page }) => {
    await page.goto(PAGE);
    await give(page, on, "a.png", "image/png");
    await expect(page.getByText("1 image", { exact: true })).toBeVisible();
    // And one more, with a file in.
    await give(page, ".tf-head", "b.png", "image/png");
    await expect(page.getByText("2 images", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(PAGE);
  });
}

test("a pasted picture goes in once, and another kind of file says why not", async ({ page }) => {
  await page.goto(PAGE);
  await give(page, ".tf-head", "notes.txt", "text/plain");
  await expect(page.getByText(/^notes\.txt: /)).toBeVisible();
  await expect(page.locator(".tf-stage [data-start]")).toBeVisible();
  await give(page, "body", "a.png", "image/png", "paste");
  await expect(page.getByText("1 image", { exact: true })).toBeVisible();
});

for (const width of [1366, 402]) {
  test(`the section's tools stay in view, with a file in and down to the help, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto(PAGE);
    const rail = page.getByRole("navigation", { name: "Image tools", exact: true });
    const names = rail.getByRole("listitem").getByRole("link");
    const open = names.and(page.locator("[aria-current=page]"));
    await expect(names).toHaveCount(26);
    await expect(open).toHaveText("Compress image");
    await page.locator('.tf-tool input[type="file"]').first().setInputFiles([png("a.png")]);
    await expect(page.getByText("1 image", { exact: true })).toBeVisible();
    await expect(names).toHaveCount(26);
    for (const part of ["#about", "#questions"]) {
      await page.locator(part).evaluate((e) => e.scrollIntoView());
      await expect(open).toBeInViewport({ ratio: 1 });
      expect(Math.abs((await rail.boundingBox())!.y)).toBeLessThan(1);
    }
    // The last one is a scroll away.
    await names.last().scrollIntoViewIfNeeded();
    await names.last().click();
    await expect(page).toHaveURL("/screenshot-mockups");
  });
}

for (const width of [1366, 402]) {
  test(`each name in On this page brings up its part and is marked, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PAGE);
    const toc = page.getByRole("navigation", { name: "On this page" });
    const links = toc.getByRole("link");
    expect(await links.count()).toBe(width > 1000 ? 10 : 6);
    for (const link of await links.all()) {
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "location");
      const part = page.locator((await link.getAttribute("href"))!);
      const at = (await part.boundingBox())!;
      expect(at.y).toBeLessThan(200);
      // Beside the text on a wide screen. On a phone only the tools stay at the top, and the part stops under them.
      if (width > 1000) await expect(link).toBeInViewport();
      else expect(at.y).toBeGreaterThan((await page.locator(".tr-rail").boundingBox())!.height);
    }
  });
}

test("search engines still get the tool, its steps and its questions", async ({ page }) => {
  await page.goto(PAGE);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data["@graph"].map((g: { "@type": string }) => g["@type"])).toEqual(["WebApplication", "HowTo", "FAQPage"]);
  await expect(page.locator("h1")).toHaveText(["Compress image"]);
});
