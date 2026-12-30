import { describe, expect, it } from "vitest";
import { checkPage } from "./check-page";
import { quietText, readSettings, settingsLine, textShade, themeSurfaces, uiCss } from "./css";
import { buildScale, inkOn } from "./scale";
import { DEFAULT_UI, cleanSettings, makeMain, renameColour, type UiSettings } from "./settings";

const with_ = (s: Partial<UiSettings>) => cleanSettings({ ...DEFAULT_UI, ...s });
/** The rules for exactly this selector, joined. */
const ruleOf = (css: string, selector: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(",").some((x) => x.trim() === selector)).map((m) => m[2]).join("");

describe("button colours", () => {
  it("a file without them says nothing about them", () => {
    const css = uiCss(DEFAULT_UI);
    expect(css).not.toContain("Button colours");
    expect(css).not.toContain("--c-hover:");
    expect(settingsLine(DEFAULT_UI)).not.toMatch(/"buttons"|"bootstrap":/);
  });

  it("come back from the file, and only shades and codes of colours the theme has get in", () => {
    const s = with_({ buttons: { success: { hover: "700", press: "#0A5C2B", text: "url(x)" as string }, nope: { hover: "700" }, danger: { hover: "750" } }, bootstrap: true });
    expect(s.buttons).toEqual({ success: { hover: "700", press: "#0a5c2b" } });
    expect(readSettings(uiCss(s))).toEqual(s);
  });

  it("a shade follows its colour, and the words follow the state's own colour", () => {
    const css = uiCss(with_({ buttons: { success: { hover: "200", selected: "#052e16" } } }));
    const mine = ruleOf(css, ".ui-btn-success");
    expect(mine).toContain("--c-hover: var(--ui-success-200);");
    expect(mine).toContain(`--c-hover-on: ${inkOn(buildScale(DEFAULT_UI.colors.success).shades[200])};`);
    expect(mine).toContain("--c-selected: #052e16;");
    expect(mine).toContain("--c-selected-on: #ffffff;");
  });

  it("the main colour's states never reach the other colours", () => {
    const css = uiCss(with_({ buttons: { primary: { hover: "900" } }, extraColors: [{ name: "accent", hex: "#db2777" }] }));
    expect(ruleOf(css, ".ui-btn")).toContain("--c-hover: var(--ui-primary-900);");
    for (const c of ["success", "success-700", "primary-300", "accent", "accent-950"]) expect(ruleOf(css, `.ui-btn-${c}`), c).toContain("--c-hover: initial;");
    expect(ruleOf(css, ".ui-btn-primary")).toContain("--c-hover: var(--ui-primary-900);");
    expect(ruleOf(css, ".ui-btn-primary")).not.toContain("initial");
  });

  it("quiet buttons take the shade you chose, and one you can read in dark mode", () => {
    const css = uiCss(with_({ buttons: { success: { quiet: "500" } } }));
    const scale = buildScale(DEFAULT_UI.colors.success);
    expect([...css.matchAll(/--ui-btn-success-text: (#\w+)/g)].map((m) => m[1])).toEqual([scale.shades[500], scale.shades[500]]);
    expect(quietText("700", scale, "#18181b", "dark")).toBe(scale.shades[300]);
    expect(quietText("50", scale, "#18181b", "dark")).toBe(scale.shades[950]);
    expect(quietText("#0f766e", scale, "#18181b", "dark")).toBe(textShade(buildScale("#0f766e"), themeSurfaces(DEFAULT_UI).dark.bg, "dark"));
  });

  it("go with a colour that gets another name, and trade places with the main one", () => {
    const s = with_({ extraColors: [{ name: "accent", hex: "#db2777" }], buttons: { accent: { hover: "800" }, primary: { press: "900" } }, gradient: { from: "accent-300", via: "", to: "primary", angle: 90 } });
    const named = cleanSettings({ ...s, ...renameColour(s, "accent", "rose") });
    expect(named.buttons).toEqual({ rose: { hover: "800" }, primary: { press: "900" } });
    expect(named.gradient.from).toBe("rose-300");
    const swapped = cleanSettings({ ...s, ...makeMain(s, "accent", "indigo") });
    expect(swapped.colors.primary).toBe("#db2777");
    expect(swapped.extraColors).toEqual([{ name: "indigo", hex: DEFAULT_UI.colors.primary }]);
    expect(swapped.buttons).toEqual({ primary: { hover: "800" }, indigo: { press: "900" } });
  });

  it("are left out with the button itself", () => {
    expect(uiCss(with_({ buttons: { success: { hover: "700" } }, leaveOut: [] }))).toContain("Button colours");
  });
});

describe("Bootstrap's own classes", () => {
  it("are left alone until you ask", () => {
    const css = uiCss(with_({ buttons: { success: { hover: "700" } } }));
    expect(css).not.toMatch(/--bs-success|\.btn-/);
    expect(css).toContain("never changes your existing Bootstrap styles");
  });

  it("btn-success is exactly the theme's colour, with its states, and the file says so", () => {
    const s = with_({ bootstrap: true, buttons: { success: { hover: "800" } }, extraColors: [{ name: "accent", hex: "#db2777" }] });
    const css = uiCss(s);
    expect(ruleOf(css, ".btn-success")).toContain("--bs-btn-bg: #16a34a;");
    expect(ruleOf(css, ".btn-success")).toContain(`--bs-btn-hover-bg: ${buildScale("#16a34a").shades[800]};`);
    expect(ruleOf(css, ".btn-accent")).toContain("--bs-btn-bg: #db2777;");
    expect(css).toContain("--bs-success-rgb: 22, 163, 74;");
    expect(css).not.toContain("never changes your existing Bootstrap styles");
  });
});

describe("classes with a colour code", () => {
  it("Check my page knows they need ui.js, and doesn't call them unknown", () => {
    const r = checkPage('<button class="ui-btn ui-btn-[#0f766e] hover:ui-bg-[#fde68a]">Save</button>', DEFAULT_UI);
    expect(r.unknown).toEqual([]);
    expect(r.script.needed).toBe(true);
    expect(checkPage('<button class="ui-btn ui-btn-success">Save</button>', DEFAULT_UI).script.needed).toBe(false);
  });
});
