import { expect, test, type Page } from "@playwright/test";
import { inkOn } from "../src/lib/ui-theme/scale";
import { watchErrors } from "./helpers";

/** A page of your own: Bootstrap, ui.css, some HTML and ui.js. */
async function realPage(page: Page, body: string) {
  await page.goto("/ui.css");
  await page.setContent(
    `<!doctype html><html lang="en"><head><link rel="stylesheet" href="/vendor/bootstrap/bootstrap.min.css"><link rel="stylesheet" href="/ui.css"><style>*{transition:none!important}</style><script src="/ui.js" defer></script></head><body class="p-3">${body}</body></html>`,
    { waitUntil: "load" },
  );
}
const look = (page: Page, selector: string, prop: "backgroundColor" | "color" | "borderTopColor") => page.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], prop);

test("a colour code in a class: components, text, backgrounds, hover, and Bootstrap's own button", async ({ page }) => {
  const errors = watchErrors(page);
  await realPage(
    page,
    `<button id="a" class="ui-btn ui-btn-[#0f766e]">a</button><button id="b" class="ui-btn ui-btn-soft ui-btn-[#0F0]">b</button>
     <span id="c" class="ui-badge ui-badge-[#be185d]">c</span><p id="d" class="ui-text-[#0369a1] ui-bg-[#fde68a] hover:ui-bg-[#000000] ui-border ui-border-[#ff0000]">d</p>
     <button id="e" class="btn btn-[#0f766e]">e</button><button id="f" class="btn btn-outline-[#0f766e]">f</button><button id="g" class="ui-btn">g</button>`,
  );
  await expect.poll(() => look(page, "#a", "backgroundColor")).toBe("rgb(15, 118, 110)");
  expect(await look(page, "#a", "color")).toBe("rgb(255, 255, 255)");
  // Three digits are the same as six, and soft is a tint of it.
  expect(await look(page, "#b", "backgroundColor")).toMatch(/^color\(srgb 0 1 0 \/ 0\.14\)$/);
  expect(await look(page, "#c", "backgroundColor")).toContain("0.14");
  expect(await look(page, "#d", "color")).toBe("rgb(3, 105, 161)");
  expect(await look(page, "#d", "borderTopColor")).toBe("rgb(255, 0, 0)");
  expect(await look(page, "#d", "backgroundColor")).toBe("rgb(253, 230, 138)");
  await page.locator("#d").hover();
  expect(await look(page, "#d", "backgroundColor")).toBe("rgb(0, 0, 0)");
  expect(await look(page, "#e", "backgroundColor")).toBe("rgb(15, 118, 110)");
  expect(await look(page, "#f", "color")).toBe("rgb(15, 118, 110)");
  await page.locator("#f").hover();
  expect(await look(page, "#f", "backgroundColor")).toBe("rgb(15, 118, 110)");
  // The hover is darker than the button, never another colour's.
  await page.locator("#a").hover();
  expect(await look(page, "#a", "backgroundColor")).toMatch(/^color\(srgb 0\.05/);
  expect(await look(page, "#g", "backgroundColor")).toBe("rgb(79, 70, 229)");
  expect(errors).toEqual([]);
});

test("codes that come later work too, one that isn't a code says so, and nothing else is written", async ({ page }) => {
  const said: string[] = [];
  page.on("console", (m) => m.type() === "warning" && said.push(m.text()));
  await realPage(page, `<div id="list"></div><button id="a" class="ui-btn">a</button><i class="x-[#fff] ui-btn-[#12]} x"></i>`);
  await page.evaluate(() => {
    document.getElementById("list")!.innerHTML = '<p><button id="late" class="ui-btn ui-btn-[#7c2d12]">late</button></p>';
    document.getElementById("a")!.classList.add("ui-btn-[#4d7c0f]");
  });
  await expect.poll(() => look(page, "#late", "backgroundColor")).toBe("rgb(124, 45, 18)");
  await expect.poll(() => look(page, "#a", "backgroundColor")).toBe("rgb(77, 124, 15)");
  const style = (await page.locator("style[data-ui-colour-codes]").textContent())!;
  expect(style.match(/\{/g)).toHaveLength(2);
  expect(said.join()).toContain('there is no style for "ui-btn-[#12]}"');
});

test("the words on a colour code are the same choice ui.css makes", async ({ page }) => {
  const codes = Array.from({ length: 120 }, (_, i) => `#${((i * 0x2a5f3b + 0x101010) % 0x1000000).toString(16).padStart(6, "0")}`);
  await realPage(page, codes.map((c) => `<button class="ui-btn ui-btn-[${c}]">x</button>`).join(""));
  await expect.poll(() => page.locator("button").first().evaluate((el) => getComputedStyle(el).getPropertyValue("--c-on"))).not.toBe("var(--ui-primary-on)");
  const got = await page.locator("button").evaluateAll((els) => els.map((el) => getComputedStyle(el).getPropertyValue("--c-on").trim()));
  expect(got).toEqual(codes.map(inkOn));
});

test("Button page: any code in the playground, and its class in the code", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/components/button");
  const stage = page.getByRole("region", { name: "Try the button" });
  await stage.getByRole("button", { name: "HTML", exact: true }).click();
  await stage.getByLabel("Your own colour code").fill("#0f766e");
  await expect(stage.locator("pre")).toContainText("ui-btn-[#0f766e]");
  const button = page.frameLocator('iframe[title="Playground preview"]').getByRole("button");
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(15, 118, 110)");
  await stage.getByRole("group", { name: "Colour", exact: true }).getByRole("button", { name: "danger" }).click();
  await expect(stage.locator("pre")).toContainText("ui-btn-danger");
  expect(errors).toEqual([]);
});
