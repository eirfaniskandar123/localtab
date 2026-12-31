import { describe, expect, it } from "vitest";
import { checkPage } from "./check-page";
import type { Values } from "./components/forms-try";
import { DEFAULT_UI, SHADES } from "./settings";
import { UTILITY_PAGES } from "./utility-pages";
import { HINTS, UTILITY_TRY, fixTry } from "./utility-tries";

/** Everything someone can pick, one option at a time from the start, and from each of those again. */
function allOf(slug: string): Values[] {
  const t = UTILITY_TRY[slug];
  const next = (v: Values) =>
    t.options(v, DEFAULT_UI).flatMap((o) => (o.shadesOf ? SHADES.map(String) : o.values.map(([id]) => id)).map((id) => fixTry(slug, { ...v, [o.id]: id }, { [o.id]: id })));
  return next(t.start).flatMap((v) => [v, ...next(v)]);
}
const classesIn = (html: string) => [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(" "));
/** The check reads the whole of ui.css each time, so it gets all the classes at once. */
const unknown = (classes: Iterable<string>) => checkPage(`<p class="${[...new Set(classes)].join(" ")}">`, DEFAULT_UI).unknown;

describe("what there is to try on the utility pages", () => {
  it("is on every page, except the one about screen sizes, which has its screens", () => {
    expect(Object.keys(UTILITY_TRY).sort()).toEqual(UTILITY_PAGES.map((p) => p.slug).filter((s) => s !== "screen-sizes").sort());
  });

  it("every choice gives classes that are in ui.css", () => {
    const used = new Set<string>();
    for (const [slug, t] of Object.entries(UTILITY_TRY))
      for (const v of allOf(slug)) {
        const html = t.make(v, DEFAULT_UI);
        const on = t.pointed?.(html) ?? "";
        expect(html, slug).not.toMatch(/undefined|NaN/);
        expect(on, "the same element, with its classes at work").not.toContain("hover:");
        for (const c of classesIn(html + on)) {
          expect(c, html).not.toBe("");
          used.add(c);
        }
      }
    expect(used.size).toBeGreaterThan(200);
    expect(unknown(used)).toEqual([]);
  });

  it("what it shows by itself can be picked too, and pointing takes the old colour away", () => {
    for (const [slug, t] of Object.entries(UTILITY_TRY)) {
      let v = t.start;
      for (const [, patch] of t.show) {
        v = fixTry(slug, { ...v, ...patch }, patch);
        for (const o of t.options(v, DEFAULT_UI)) if (!o.shadesOf) expect(o.values.map(([id]) => id), `${slug} ${o.id}`).toContain(v[o.id]);
      }
    }
    const t = UTILITY_TRY["hover-and-focus"];
    expect(t.pointed!(t.make(t.start, DEFAULT_UI))).toContain('class="ui-transition ui-rounded-lg ui-font-semibold px-3 py-2 text-decoration-none ui-bg-primary-700 ui-text-white"');
  });

  it("VS Code's list on Add ui.css has real classes, and they start with what is typed", () => {
    expect(unknown(HINTS.flatMap((h) => h.list))).toEqual([]);
    for (const { typed, list } of HINTS) for (const c of list) expect(c.startsWith(typed.split(" ").at(-1)!), `${typed}: ${c}`).toBe(true);
  });
});
