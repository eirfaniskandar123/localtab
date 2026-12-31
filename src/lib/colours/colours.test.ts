import { parse } from "culori";
import { describe, expect, it } from "vitest";
import { contrast, DARK_INK } from "@/lib/ui-theme/scale";
import { SHADES } from "@/lib/ui-theme/settings";
import { CODE_KINDS, codeOf, variablesOf } from "./codes";
import { COLOUR_FAMILIES, GREY_FAMILIES } from "./families";

const ALL = [...COLOUR_FAMILIES, ...GREY_FAMILIES];

describe("the colour library", () => {
  it("has 18 colours and 4 greys, each with 11 shades that get darker", () => {
    expect([COLOUR_FAMILIES.length, GREY_FAMILIES.length]).toEqual([18, 4]);
    expect(new Set(ALL.map((f) => f.id)).size).toBe(22);
    for (const f of ALL) {
      const dark = SHADES.map((s) => contrast(f.shades[s], "#ffffff"));
      expect(Object.keys(f.shades)).toHaveLength(11);
      for (let i = 1; i < 11; i++) expect(dark[i], `${f.id}-${SHADES[i]}`).toBeGreaterThan(dark[i - 1]);
    }
    const codes = ALL.flatMap((f) => Object.values(f.shades));
    expect(codes.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
    expect(new Set(codes).size).toBe(242);
  });

  // The page says so.
  it("has dark shades that read well on the light ones, and white words that read well on 700", () => {
    for (const f of ALL) {
      for (const [words, ground] of [[800, 50], [800, 100], [800, 200]] as const) expect(contrast(f.shades[words], f.shades[ground]), `${f.id} ${words} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      for (const s of [50, 300, 500] as const) expect(contrast(DARK_INK, f.shades[s]), `dark on ${f.id}-${s}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(f.shades[700], "#ffffff"), `white on ${f.id}-700`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("writes a colour in four ways that all mean the same", () => {
    expect(CODE_KINDS.map((k) => codeOf("#0d9488", k))).toEqual(["#0d9488", "rgb(13, 148, 136)", "hsl(175, 84%, 32%)", "oklch(0.6 0.104 184.7)"]);
    expect(CODE_KINDS.map((k) => codeOf("#808080", k))).toEqual(["#808080", "rgb(128, 128, 128)", "hsl(0, 0%, 50%)", "oklch(0.6 0 0)"]);
    for (const f of ALL) for (const s of SHADES) for (const k of CODE_KINDS) expect(parse(codeOf(f.shades[s], k)), `${f.id}-${s} ${k}`).toBeTruthy();
  });

  it("gives all eleven as CSS variables", () => {
    const lines = variablesOf("teal", COLOUR_FAMILIES.find((f) => f.id === "teal")!.shades, "hex").split("\n");
    expect(lines).toHaveLength(11);
    expect(lines[0]).toMatch(/^--teal-50: #[0-9a-f]{6};$/);
  });
});
