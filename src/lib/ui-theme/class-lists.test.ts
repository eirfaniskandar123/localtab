import { readFileSync } from "node:fs";
import postcss, { type AtRule, type Rule } from "postcss";
import { describe, expect, it } from "vitest";
import { checkPage } from "./check-page";
import { uiCss } from "./css";
import { DEFAULT_UI, cleanSettings, colorNameProblem } from "./settings";

const CSS = uiCss(DEFAULT_UI);
/** Every rule whose selector is this class alone, with the media query around it. */
function find(selector: string) {
  const out: { media: string; decls: string }[] = [];
  postcss.parse(CSS).walkRules((r: Rule) => {
    if (r.selectors.includes(selector)) out.push({ media: r.parent?.type === "atrule" ? (r.parent as AtRule).params : "", decls: r.nodes.map(String).join("; ") });
  });
  return out;
}
const at = (selector: string) => {
  const i = CSS.indexOf(`\n${selector} {`);
  expect(i, selector).toBeGreaterThan(0);
  return i;
};

describe("motion, layout and effect classes", () => {
  it("move, turn and size up without undoing each other", () => {
    expect(find(".ui-scale-105")[0].decls).toBe("scale: 1.05");
    expect(find(".-ui-rotate-6")[0].decls).toBe("rotate: -6deg");
    expect(find(".-ui-translate-y-0\\.5")[0].decls).toBe("--ui-move-y: -.125rem; translate: var(--ui-move-x) var(--ui-move-y)");
    // A child doesn't move with its parent's value, and a blur in a blurred parent isn't blurred twice.
    for (const v of ["move-x", "move-y", "fx-blur", "fx-grey"]) expect(CSS).toMatch(new RegExp(`@property --ui-${v} \\{[^}]*inherits: false`));
  });

  it("hover: and group-hover: only where there is a pointer that hovers", () => {
    for (const cls of [".hover\\:ui-scale-105:hover", ".group:hover .group-hover\\:ui-translate-x-1", ".hover\\:ui-grayscale-0:hover", ".hover\\:ui-opacity-80:hover", ".hover\\:ui-ring-2:hover:not(:focus-visible)"]) {
      expect(find(cls).map((r) => r.media), cls).toEqual(["(hover: hover)"]);
    }
  });

  it("a ring leaves the shadow and the keyboard's focus ring alone", () => {
    const [ring] = find(".ui-ring-2:not(:focus-visible)");
    expect(ring.decls).toBe("outline: 2px solid var(--ui-primary)");
    expect(at(".ui-ring-success:not(:focus-visible)")).toBeGreaterThan(at(".ui-ring-4:not(:focus-visible)"));
  });

  it("one side wins over two, two over all, and a wide screen over a phone", () => {
    expect(at(".ui-px-3")).toBeGreaterThan(at(".ui-p-24"));
    expect(at(".ui-pt-3")).toBeGreaterThan(at(".ui-py-24"));
    expect(at(".ui-mb-3")).toBeGreaterThan(at(".ui-m-24"));
    expect(at(".ui-duration-300")).toBeGreaterThan(at(".ui-transition"));
    const wide = find(".md\\:ui-grid-cols-3");
    expect(wide.map((r) => r.media)).toEqual([`(min-width: ${DEFAULT_UI.breakpoints.md}px)`]);
    expect(CSS.indexOf(".md\\:ui-p-3 {")).toBeGreaterThan(at(".ui-mb-24"));
    const own = uiCss(cleanSettings({ ...DEFAULT_UI, breakpointPreset: "custom", breakpoints: { ...DEFAULT_UI.breakpoints, md: 800 } }));
    expect(own).toMatch(/@media \(min-width: 800px\) \{\n {2}\.md\\:ui-grid-cols-1 /);
  });

  it("nothing moves for people who ask for less motion", () => {
    const calm = CSS.slice(CSS.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    for (const cls of [".ui-transition", ".ui-animate-bounce", ".ui-animate-spin", ".ui-scroll-smooth"]) expect(calm).toContain(cls);
  });

  it("every movement an animation names is in the file", () => {
    for (const m of CSS.matchAll(/animation(?:-name)?: (ui-[a-z-]+)/g)) expect(CSS, m[1]).toContain(`@keyframes ${m[1]} {`);
  });

  it("Check my page knows them, and says which group is missing", () => {
    const page = '<div class="group ui-grid-cols-2 md:ui-grid-cols-4"><i class="ui-transition hover:-ui-translate-y-0.5 group-hover:ui-ring-2 ui-line-clamp-2"></i></div>';
    expect(checkPage(page, DEFAULT_UI)).toMatchObject({ classes: 6, unknown: [], missing: [] });
    const without = cleanSettings({ ...DEFAULT_UI, utilities: { ...DEFAULT_UI.utilities, motion: false, layout: false } });
    const report = checkPage(page, without);
    expect(report.missing.map((m) => m.fix).filter((x, i, all) => all.indexOf(x) === i).sort()).toEqual(["Turn on the grid, space and size utilities", "Turn on the motion utilities"]);
    expect([...report.add.utilities].sort()).toEqual(["layout", "motion"]);
  });

  it("a colour can't take a name these classes use", () => {
    for (const n of ["balance", "pretty", "fx", "move"]) expect(colorNameProblem(n), n).toMatch(/already used/);
  });

  it("every class on the Utilities pages is in ui.css", () => {
    const page = readFileSync("src/components/components-page/doc/utility-topics.tsx", "utf8");
    const used = [...page.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter((c) => /^(?:[a-z-]+:)*-?ui-[a-z0-9.:-]+$/.test(c) && !c.endsWith("-"));
    expect(used.length).toBeGreaterThan(80);
    expect(checkPage(`<p class="${used.join(" ")}">`, DEFAULT_UI).unknown).toEqual([]);
  });
});
