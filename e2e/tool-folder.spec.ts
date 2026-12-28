import { expect, type Page, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { png, watchErrors } from "./helpers";
import { FILE_TOOLS, STEP_TOOLS, TYPING_TOOLS, WORK_TOOLS } from "../src/components/tool/page/folder-tools";

/** The page of a tool (src/components/tool/page). This one starts with a file. */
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

test("every tool that starts with a file has this page: its section's tools, one folder and one name", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 402, height: 740 });
  for (const tool of FILE_TOOLS) {
    await page.goto(`/${tool}`);
    await expect(page.locator(".tr-rail [aria-current=page]"), tool).toBeInViewport();
    await expect(page.locator("h1"), tool).toHaveCount(1);
    // The SVG optimizer opens with its samples in, so its folder comes with Clear.
    if (tool !== "svg-optimizer") await expect(page.locator(".tf-stage [data-start]"), tool).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tool).toBeLessThanOrEqual(402);
  }
});

for (const [width, height] of [[1366, 768], [402, 740]]) {
  test(`every tool you type in has one folder with its answer, at ${width} px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    for (const tool of TYPING_TOOLS) {
      await page.goto(`/${tool}`);
      await expect(page.locator(".tr-rail [aria-current=page]"), tool).toBeInViewport();
      await expect(page.locator("h1"), tool).toHaveCount(1);
      const answer = page.locator(".tt-tool [data-answer]");
      await expect(answer, tool).toHaveCount(1);
      await expect(answer, tool).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), tool).toBeLessThanOrEqual(width);
      if (width < 1000) continue;
      // As far from the list of tools as the logo is from it, and beside the folder unless that is a wide one.
      const [title, logo, folder] = await Promise.all([page.locator("h1"), page.locator("header a").first(), answer].map((e) => e.boundingBox()));
      expect(Math.abs(title!.x - logo!.x), tool).toBeLessThan(6);
      if (tool === "text-compare") expect(folder!.y, tool).toBeGreaterThan(title!.y + title!.height);
      else expect(folder!.x, tool).toBeGreaterThan(title!.x + title!.width);
    }
  });
}

for (const [width, height] of [[1366, 768], [402, 740]]) {
  test(`every tool with a work area has this page, at ${width} px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    for (const tool of WORK_TOOLS) {
      await page.goto(`/${tool}`);
      await expect(page.locator(".tr-rail [aria-current=page]"), tool).toBeInViewport();
      await expect(page.locator(".tf-head h1"), tool).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), tool).toBeLessThanOrEqual(width);
      if (width < 1000) continue;
      const [title, logo] = await Promise.all([page.locator(".tf-head h1"), page.locator("header a").first()].map((e) => e.boundingBox()));
      expect(Math.abs(title!.x - logo!.x), tool).toBeLessThan(6);
    }
  });
}

for (const [width, height] of [[1366, 768], [402, 740]]) {
  test(`a tool with steps has them ${width > 1000 ? "at the left" : "on top"} and no folder, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const tool of STEP_TOOLS) {
      await page.goto(`/${tool}`);
      await expect(page.locator(".tr-rail [aria-current=page]"), tool).toBeInViewport();
      await expect(page.locator(".tf-head h1"), tool).toHaveCount(1);
      await expect(page.locator(".tf-stage, [data-start]"), tool).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), tool).toBeLessThanOrEqual(width);
      const steps = page.locator('[aria-label="Steps"]');
      await expect(steps.getByRole("button"), tool).toHaveCount(4);
      const drop = page.locator(".ts-tool .dropzone, .ts-own main [class*=border-dashed]").first();
      const [title, logo, list, box] = await Promise.all([page.locator(".tf-head h1"), page.locator("header a").first(), steps, drop].map((e) => e.boundingBox()));
      expect(list!.y, tool).toBeGreaterThan(title!.y + title!.height);
      if (width > 1000) {
        expect(Math.abs(title!.x - logo!.x), tool).toBeLessThan(6);
        expect(box!.x, tool).toBeGreaterThan(list!.x + list!.width);
      } else expect(box!.y, tool).toBeGreaterThan(list!.y + list!.height);
    }
  });
}

test("Match data takes a file dropped beside its box once, and its steps stay in view", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/match-data");
  const rows = Array.from({ length: 40 }, (_, i) => `Shop ${i},${i}`).join("\n");
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.items.add(new File([text], "shops.csv", { type: "text/csv" }));
    const on = document.querySelector(".tf-head")!;
    for (const kind of ["dragover", "drop"]) on.dispatchEvent(new DragEvent(kind, { bubbles: true, cancelable: true, dataTransfer: data }));
  }, `Shop,Amount\n${rows}`);
  await expect(page.locator(".ts-tool").getByText("shops.csv", { exact: true })).toHaveCount(1);
  await page.evaluate(() => scrollBy(0, 250));
  await expect(page.locator('[aria-label="Steps"]')).toBeInViewport({ ratio: 1 });
});

test("Icon Refactor takes a picture dropped beside its box, and another one after it", async ({ page }) => {
  await page.goto("/icon-refactor");
  for (const name of ["a.png", "b.png"]) {
    await give(page, ".tf-head", name, "image/png");
    await expect(page.locator(".ts-tool").getByText(name, { exact: true }).first()).toBeVisible();
  }
  await expect(page).toHaveURL("/icon-refactor");
});

test("Icon Refactor's help covers the page, and closes", async ({ page }) => {
  for (const width of [1366, 402]) {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/icon-refactor");
    const help = page.getByRole("heading", { name: "How it works" });
    await expect(async () => {
      await page.getByRole("button", { name: "Help" }).click({ timeout: 1000 });
      await expect(help).toBeVisible({ timeout: 1000 });
    }).toPass();
    // Nothing of the page lies over it: not the list of tools, not the bar.
    expect(await page.evaluate(() => [[5, 300], [innerWidth - 20, 20], [innerWidth - 20, 90]].every(([x, y]) => !!document.elementFromPoint(x, y)!.closest(".fixed.inset-0")))).toBe(true);
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(help).toHaveCount(0);
  }
});

test("a work area fits the window with its settings beside it, and stays in view", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/thumbnail-maker");
  const picture = page.getByRole("application");
  await expect(picture).toBeInViewport({ ratio: 1 });
  const [title, box, aside] = await Promise.all([page.locator("h1"), picture, page.locator(".tf-tool aside")].map((e) => e.boundingBox()));
  expect(box!.y).toBeGreaterThan(title!.y + title!.height);
  expect(aside!.x).toBeGreaterThan(box!.x + box!.width);
  // It keeps the shape of a thumbnail.
  expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
  await page.evaluate(() => scrollBy(0, 300));
  await expect(picture).toBeInViewport({ ratio: 1 });
});

test("Excel to PDF's preview stays in view beside its long settings", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/excel-to-pdf");
  const rows = Array.from({ length: 60 }, (_, i) => `Person ${i},Lagos,${i}`).join("\n");
  await page.locator('.tf-tool input[type="file"]').first().setInputFiles([{ name: "people.csv", mimeType: "text/csv", buffer: Buffer.from(`Name,City,Amount\n${rows}`) }]);
  const preview = page.locator(".tf-tool aside + *");
  await expect(preview).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => scrollTo(0, 500));
  await expect.poll(async () => (await preview.boundingBox())!.y).toBeGreaterThan(20);
});

test("an empty plan has the folder back, and a drop area inside a tool leaves the page as it is", async ({ page }) => {
  await page.goto("/feed-planner");
  await page.getByRole("button", { name: "Start with an empty plan" }).click();
  await expect(page.locator(".tf-stage [data-start]")).toBeVisible();
  await expect(page.locator(".tf-tool aside")).toHaveCount(0);
  await page.getByRole("button", { name: "Add an empty spot" }).click();
  await expect(page.locator(".tf-tool aside")).toBeVisible();

  await page.goto("/sign-pdf");
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  await page.locator('.tf-tool input[type="file"]').first().setInputFiles([{ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) }]);
  await page.getByText("Upload a picture").click();
  await expect(page.getByText("Drop a picture of your signature")).toBeVisible();
  await expect(page.locator("[data-start]")).toHaveCount(0);
  const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Choose a picture" }).click()]);
  expect(picker.isMultiple()).toBe(false);
});

test("the answer stays in view beside a long form", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/qr-code-generator");
  const answer = page.locator("[data-answer]");
  const before = (await answer.boundingBox())!.y;
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 160);
  await expect.poll(async () => (await answer.boundingBox())!.y).toBeLessThan(before);
  expect((await answer.boundingBox())!.y).toBeGreaterThan(30);
});

test("an answer taller than the window stops when its last part shows, with its buttons in reach", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/bibtex-ris-converter");
  const answer = page.locator("[data-answer]");
  const end = async () => {
    const at = (await answer.boundingBox())!;
    return Math.round(at.y + at.height);
  };
  expect(await end()).toBeGreaterThan(768);
  // Only as far as the folder needs, with the form still going on beside it.
  await page.evaluate((by) => scrollBy(0, by), (await end()) - 768 + 100);
  await expect.poll(end).toBeLessThanOrEqual(768);
  expect(await end()).toBeGreaterThan(740);
  await expect(answer.getByRole("button", { name: /^Download/ })).toBeInViewport({ ratio: 1 });
});

test("what a tool has beside its drop area still works", async ({ page }) => {
  await page.goto("/file-hash");
  await page.getByPlaceholder(/^Paste the checksum/).click();
  await expect(page.getByPlaceholder(/^Paste the checksum/)).toBeFocused();
  for (const tool of ["upscale-image", "voice-cleanup"]) {
    await page.goto(`/${tool}`);
    // A real click fails when something lies over the button.
    await page.getByRole("button", { name: "Try the sample" }).click({ trial: true, timeout: 5000 });
  }
});

for (const [tool, name, says] of [
  ["trim-video", "broken.mp4", /^This isn't a video or audio file/],
  ["merge-pdf", "broken.pdf", "broken.pdf: it doesn't open as a PDF"],
  ["image-to-base64", "notes.xyz", /^notes\.xyz can't be used here/],
] as const) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${tool} says why it can't use a file, on a plain card, in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(`/${tool}`);
      await page.locator('.tf-tool input[type="file"]').first().setInputFiles([{ name, mimeType: "", buffer: Buffer.from("not a real file") }]);
      const message = page.locator(".tf-tool").getByText(says);
      await expect(message).toBeVisible();
      const contrast = await message.evaluate((e) => {
        const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const light = (colour: string) => {
          pen.clearRect(0, 0, 1, 1);
          pen.fillStyle = colour;
          pen.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
          if (a < 255) return NaN; // The folder shows through.
          const [x, y, z] = [r, g, b].map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4);
          return 0.2126 * x + 0.7152 * y + 0.0722 * z;
        };
        const pair = [light(getComputedStyle(e).color), light(getComputedStyle(e.closest("[role=alert], ul")!).backgroundColor)];
        return (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
      });
      expect(contrast).toBeGreaterThan(4.5);
    });
  }
}
