import { describe, expect, it } from "vitest";
import { UI_COMPONENTS, componentById } from ".";
import { CHARTS_TRY } from "./charts-try";
import { DISPLAY_TRY } from "./display-try";
import { FEEDBACK_TRY } from "./feedback-try";
import { type Side, authHtml, panelBlade, panelHtml } from "./layout";
import { LAYOUT_TRY } from "./layout-try";
import { NAVIGATION_TRY } from "./navigation-try";
import { PARTS_TRY } from "./parts-try";
import type { Try, Values } from "./forms-try";

/** Every choice of every option, on its own and after each of the others, as clicks would make it. */
function each(t: Try): Values[] {
  const pick = (from: Values) => t.options(from).flatMap((o) => o.values.map(([value]) => ((patch) => t.fix?.({ ...from, ...patch }, patch) ?? { ...from, ...patch })({ [o.id]: value })));
  const one = pick(t.start);
  return [t.start, ...one, ...one.flatMap(pick)];
}
const optionsOf = (id: string) => componentById(id)!.options.flatMap(([name]) => name.split(/[ ,]+/).map((n) => n.replace(/^:/, "")));

describe("the playgrounds of Data display, Table parts, Charts, Navigation, Feedback and Layout", () => {
  it("has one for each of their components, except the data table and the side panel, which have their own", () => {
    const ids = (group: string) => UI_COMPONENTS.filter((c) => c.group === group && !["data-table", "offcanvas"].includes(c.id)).map((c) => c.id).sort();
    expect(Object.keys(DISPLAY_TRY).sort()).toEqual(ids("display"));
    expect(Object.keys(PARTS_TRY).sort()).toEqual(ids("tables"));
    expect(Object.keys(CHARTS_TRY).sort()).toEqual(ids("charts"));
    expect(Object.keys(NAVIGATION_TRY).sort()).toEqual(ids("navigation"));
    expect(Object.keys(FEEDBACK_TRY).sort()).toEqual(ids("feedback"));
    expect(Object.keys(LAYOUT_TRY).sort()).toEqual(ids("layout"));
  });
  for (const [id, t] of Object.entries({ ...DISPLAY_TRY, ...PARTS_TRY, ...CHARTS_TRY, ...NAVIGATION_TRY, ...FEEDBACK_TRY, ...LAYOUT_TRY })) {
    const [first] = componentById(id)!.examples;
    // The page leaves the first example out of its list, unless the playground stands apart.
    it(`${id} starts with its first example, or says it stands apart`, () => {
      const { html, blade } = t.make(t.start);
      const same = blade === first.blade && html === first.html;
      expect(same).toBe(!t.apart);
      if (!t.apart) {
        expect(blade).toBe(first.blade);
        expect(html).toBe(first.html);
      }
    });

    it(`${id} writes every choice, and only with options its components have`, () => {
      for (const v of each(t)) {
        const { html, blade } = t.make(v);
        expect(html + blade).not.toMatch(/undefined|\[object|, ,/);
        for (const [, name, attrs] of blade.replace(/"[^"]*"/g, '""').matchAll(/<x-ui\.([a-z-]+)([^>]*?)\/?>/g)) {
          for (const [, a] of attrs.matchAll(/(?:^|\s):?([a-z][a-z-]*)/g)) expect([...optionsOf(name), "style", "class", "aria-label", ...(name === "button" ? ["name", "value", "onclick"] : name === "input" ? ["autocomplete", "required"] : [])], `${a} of ${name} in ${blade}`).toContain(a);
        }
        const names = [...html.matchAll(/ id="([^"]+)"/g)].map(([, x]) => x);
        expect(new Set(names).size).toBe(names.length);
        for (const [, of] of html.matchAll(/(?:aria-controls|for)="([^"]+)"/g)) expect(names).toContain(of);
        // What it clicks by itself is there to click.
        if (v === t.start) for (const [, what] of t.clicks ?? []) expect(t.draw?.(html, v) ?? html).toContain(what.replace(/\[([^\]]*)\]/, "$1"));
      }
    });

    it(`${id} never keeps a value its options don't have`, () => {
      for (const v of each(t)) for (const o of t.options(v)) expect(o.values.map(([x]) => x), `${o.id} of ${id}`).toContain(v[o.id]);
    });
  }

  it("the side panel: each side with each content, opened by its own button and named by its title", () => {
    for (const inside of ["filters", "menu"] as const)
      for (const side of ["end", "start", "top", "bottom"] as Side[]) {
        const [html, blade] = [panelHtml({ inside, side }), panelBlade({ inside, side })];
        expect(html).toContain(`class="offcanvas offcanvas-${side} ui-panel"`);
        expect(html).toContain(`data-bs-target="#${inside}"`);
        expect(html).toContain(`id="${inside}" aria-labelledby="${inside}-title"`);
        expect(blade.includes(`placement="${side}"`)).toBe(side !== "end");
        expect(blade).toContain(`<x-ui.offcanvas id="${inside}"`);
      }
  });

  it("a login page with a mistake never says whether the email exists", () => {
    const html = authHtml({ page: "login", foot: true, wrong: true });
    expect(html).toContain("That email or password is wrong.");
    expect(html.match(/ui-error/g)).toHaveLength(1);
  });
});
