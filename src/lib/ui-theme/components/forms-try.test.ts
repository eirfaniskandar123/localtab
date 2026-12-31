import { describe, expect, it } from "vitest";
import { componentById } from ".";
import { stack } from "./forms";
import { FORMS_TRY, type Try, type Values } from "./forms-try";

/** Every choice of every option, on its own, as a click would make it. */
const each = (t: Try): Values[] => [t.start, ...t.options(t.start).flatMap((o) => o.values.map(([value]) => { const patch = { [o.id]: value }; const next = { ...t.start, ...patch }; return t.fix?.(next, patch) ?? next; }))];

describe("the playgrounds of the form inputs", () => {
  for (const [id, t] of Object.entries(FORMS_TRY)) {
    const c = componentById(id)!;
    // The page leaves the first example out of its list, because the playground starts with it.
    it(`${id} starts with its first example`, () => {
      const { html, blade } = t.make(t.start);
      const [first] = c.examples;
      expect(blade).toBe(first.blade);
      expect(first.column ? stack(html) : html).toBe(first.html);
    });

    it(`${id} writes every choice, and only with options it has`, () => {
      const known = [...c.options.flatMap(([name]) => name.split(/[ ,]+/)), "disabled", "accept"];
      for (const v of each(t)) {
        const { html, blade } = t.make(v);
        expect(html + blade).not.toMatch(/undefined|\[object/);
        const own = blade.replace(/"[^"]*"/g, '""').match(/[\s:]([a-z][a-z0-9-]*)(?==|\s|$)/g) ?? [];
        for (const a of own.map((x) => x.replace(/^[\s:]+/, ""))) expect(known, `${a} in ${blade}`).toContain(a);
        // The hint and the error are tied to the field.
        for (const [, by] of html.matchAll(/aria-describedby="([^"]+)"/g)) for (const ref of by.split(" ")) expect(html).toContain(`id="${ref}"`);
        for (const [, of] of html.matchAll(/for="([^"]+)"/g)) expect(html).toContain(`id="${of}"`);
        if (v.state === "error") expect(blade).toContain('error="');
        if (v.state === "disabled") expect(html).toContain(" disabled");
        if (v.state !== "disabled") expect(html).not.toContain(" disabled");
      }
    });

    it(`${id} never keeps a value its options don't have`, () => {
      for (const v of each(t)) for (const o of t.options(v)) expect(o.values.map(([x]) => x), `${o.id} of ${id}`).toContain(v[o.id]);
    });
  }
});
